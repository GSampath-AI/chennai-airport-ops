import type { Alert, Bag, Belt, Equipment, Flight, QueuePoint, WeatherObs, Zone } from '@/core/schemas';
import { deriveAlerts } from '@/core/ops/alertRules';
import { weatherAt, type WeatherNow } from '@/core/ops/weather';
import { computeBaggageState } from './baggageModel';
import { computeCrowdHistory, computeCrowdState } from './crowdModel';
import {
  applyRunwayDelay,
  idealWindows,
  phaseAt,
  phaseToStatus,
  progressInPhase,
} from './flightLifecycle';
import { buildDefaultLayout } from './layout';
import { pathForPhase, samplePath } from './paths';
import { buildTaxiGraph, hitsTerminal, type BuiltTaxiGraph } from './taxiGraph';
import { computeQueueLive } from './queueModel';
import {
  assignRunwaySlots,
  collectRunwayEvents,
  type AssignedSlot,
} from './runwayOccupancy';
import type {
  AircraftMotion,
  RunwayOccupancy,
  SimInitPayload,
  SimLayout,
  SimSnapshot,
} from './types';

export class SimEngine {
  private flights: Flight[] = [];
  private zones: Zone[] = [];
  private queuePoints: QueuePoint[] = [];
  private bags: Bag[] = [];
  private belts: Belt[] = [];
  private equipment: Equipment[] = [];
  private weatherSeries: WeatherObs[] = [];
  private seedAlerts: Alert[] = [];
  private layout: SimLayout = buildDefaultLayout([]);
  private graph: BuiltTaxiGraph | null = null;
  private slotsByFlight = new Map<string, AssignedSlot>();
  private runwayIds: string[] = ['RWY_07_25', 'RWY_12_30'];
  private simTimeMs = 0;
  private dayStartMs = 0;
  private randomSeed = 0;

  init(payload: SimInitPayload): void {
    this.randomSeed = payload.seed.meta.randomSeed;
    this.layout = payload.layout;
    this.graph = payload.taxiGraph ? buildTaxiGraph(payload.taxiGraph) : null;
    this.zones = payload.seed.zones;
    this.queuePoints = payload.seed.queuePoints;
    this.bags = payload.seed.bags;
    this.belts = payload.seed.belts;
    this.equipment = payload.seed.equipment;
    this.weatherSeries = payload.seed.weather;
    this.seedAlerts = payload.seed.alerts;
    this.runwayIds = payload.seed.runways.map((r) => r.id);
    if (this.runwayIds.length === 0) this.runwayIds = ['RWY_07_25', 'RWY_12_30'];

    const stands = payload.seed.stands.map((s) => s.id);
    // Ensure layout has every stand
    const filled = buildDefaultLayout(stands);
    this.layout = {
      ...payload.layout,
      stands: { ...filled.stands, ...payload.layout.stands },
    };

    this.flights = assignGates(payload.seed.flights, stands, this.randomSeed);
    const events = collectRunwayEvents(this.flights);
    const slots = assignRunwaySlots(events, this.runwayIds);
    this.slotsByFlight = new Map(slots.map((s) => [s.flightId, s]));
    this.simTimeMs = payload.startMs;
    this.dayStartMs = Date.parse(`${payload.seed.meta.simDay}T05:00:00+05:30`);
  }

  seek(simTimeMs: number): SimSnapshot {
    this.simTimeMs = simTimeMs;
    return this.snapshot();
  }

  tick(deltaSimMs: number): SimSnapshot {
    this.simTimeMs += deltaSimMs;
    return this.snapshot();
  }

  getSimTimeMs(): number {
    return this.simTimeMs;
  }

  snapshot(): SimSnapshot {
    const flights: Flight[] = [];
    const aircraft: AircraftMotion[] = [];
    const runways: RunwayOccupancy[] = this.runwayIds.map((id) => ({
      runwayId: id,
      flightId: null,
      untilMs: 0,
    }));

    for (const base of this.flights) {
      const slot = this.slotsByFlight.get(base.id);
      let windows = idealWindows(base);
      if (slot) {
        windows = applyRunwayDelay(windows, slot.kind, slot.delayMs);
      }

      const phase = phaseAt(windows, this.simTimeMs);
      const status = phaseToStatus(phase);
      const delayed =
        base.delayMinutes > 15 && (phase === 'Scheduled' || phase === 'Boarding' || phase === 'Inbound')
          ? 'Delayed'
          : status;

      const flight: Flight = {
        ...base,
        status: base.status === 'Cancelled' || base.status === 'Diverted' ? base.status : delayed,
        standId: base.standId,
        gateId: base.gateId,
      };
      flights.push(flight);

      const runwayId = slot?.runwayId ?? null;
      const path = pathForPhase(
        this.layout,
        phase,
        {
          standId: flight.standId,
          runwayId,
          direction: flight.direction,
        },
        this.graph,
      );
      const t = progressInPhase(windows, phase, this.simTimeMs);
      const sampled = samplePath(path, t);

      // Raise altitude on inbound / departed climb. Ground phases stay on the pavement.
      const position = [...sampled.position] as [number, number, number];
      if (phase === 'Inbound') position[1] = 180 * (1 - t) + 20;
      else if (phase === 'Departed') position[1] = 20 + 200 * t;
      else position[1] = 0;

      if (
        this.graph &&
        phase !== 'Inbound' &&
        phase !== 'Departed' &&
        hitsTerminal(position, this.graph.terminals, 4)
      ) {
        const park = flight.standId ? this.graph.parking[flight.standId] : undefined;
        if (park) {
          position[0] = park[0];
          position[1] = 0;
          position[2] = park[2];
        }
      }

      const movingPhases: typeof phase[] = [
        'Inbound',
        'Landing',
        'TaxiIn',
        'Pushback',
        'TaxiOut',
        'TakeOff',
        'Departed',
      ];
      const isMoving = movingPhases.includes(phase) && !(phase === 'Departed' && t > 0.95);
      // Park a sparse subset at gates so the apron looks alive without flooding the GPU
      const parkHash = flight.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const isParked =
        (phase === 'AtGate' || phase === 'Boarding') && parkHash % 4 === 0;

      if (
        flight.status !== 'Cancelled' &&
        flight.status !== 'Diverted' &&
        (isMoving || isParked)
      ) {
        aircraft.push({
          aircraftId: flight.aircraftId,
          flightId: flight.id,
          flightNo: flight.flightNo,
          phase,
          status: flight.status,
          position,
          heading: sampled.heading,
          standId: flight.standId,
          runwayId,
          visible: true,
        });
      }

      if (slot && this.simTimeMs >= slot.startMs && this.simTimeMs < slot.endMs) {
        const occ = runways.find((r) => r.runwayId === slot.runwayId);
        if (occ) {
          occ.flightId = flight.id;
          occ.untilMs = slot.endMs;
        }
      }
    }

    const zoneOccupancy = computeCrowdState(this.zones, flights, this.simTimeMs);
    const queueLive = computeQueueLive(this.queuePoints, flights, zoneOccupancy, this.simTimeMs);
    const crowdHistory = computeCrowdHistory(this.zones, flights, this.dayStartMs);
    const baggage = computeBaggageState(this.bags, this.belts, flights, this.simTimeMs);
    const weatherNow: WeatherNow = weatherAt(this.weatherSeries, this.simTimeMs);
    const alerts = deriveAlerts({
      simTimeMs: this.simTimeMs,
      flights,
      aircraft,
      equipment: this.equipment,
      zoneOccupancy,
      queueLive,
      belts: baggage.belts,
      bags: baggage.bags,
      weather: weatherNow,
      seedAlerts: this.seedAlerts,
    });

    return {
      simTimeMs: this.simTimeMs,
      flights,
      aircraft,
      runways,
      zoneOccupancy,
      queueLive,
      crowdHistory,
      bags: baggage.bags,
      belts: baggage.belts,
      bhs: baggage.bhs,
      baggageKpis: baggage.kpis,
      alerts,
      weatherNow,
    };
  }
}

function assignGates(flights: Flight[], standIds: string[], seed: number): Flight[] {
  if (standIds.length === 0) return flights;
  let cursor = seed % standIds.length;
  return flights.map((f) => {
    if (f.standId && standIds.includes(f.standId)) return f;
    const standId = standIds[cursor % standIds.length]!;
    cursor += 1;
    return {
      ...f,
      standId,
      gateId: f.gateId ?? `GATE_AUTO_${standId}`,
    };
  });
}

/** Pure helper for tests — same snapshot for same inputs. */
export function computeSnapshotAt(
  payload: SimInitPayload,
  simTimeMs: number,
): SimSnapshot {
  const engine = new SimEngine();
  engine.init(payload);
  return engine.seek(simTimeMs);
}
