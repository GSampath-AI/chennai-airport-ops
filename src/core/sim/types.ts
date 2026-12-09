import type { Alert, Bag, Belt, Equipment, Flight, FlightStatus, QueuePoint, WeatherObs, Zone } from '@/core/schemas';
import type { WeatherNow } from '@/core/ops/weather';
import type { BaggageKpis, BagLive, BeltLive, BhsStage } from './baggageModel';
import type { CrowdHistoryPoint, ZoneOccupancy } from './crowdModel';
import type { QueueLive } from './queueModel';
import type { TaxiGraphFile } from './taxiGraph';

export type Vec3 = [number, number, number];

/** Ops phases used by the Stage 3 lifecycle (maps onto FlightStatus). */
export type LifecyclePhase =
  | 'Scheduled'
  | 'Boarding'
  | 'Inbound'
  | 'Landing'
  | 'TaxiIn'
  | 'AtGate'
  | 'Pushback'
  | 'TaxiOut'
  | 'TakeOff'
  | 'Departed'
  | 'Delayed'
  | 'Cancelled'
  | 'Diverted';

export interface SimLayout {
  stands: Record<string, Vec3>;
  runways: Record<
    string,
    {
      id: string;
      thresholdA: Vec3;
      thresholdB: Vec3;
      holdA: Vec3;
      holdB: Vec3;
    }
  >;
  approach: Record<string, Vec3>;
  departureClimb: Record<string, Vec3>;
}

export interface AircraftMotion {
  aircraftId: string;
  flightId: string;
  flightNo: string;
  phase: LifecyclePhase;
  status: FlightStatus;
  position: Vec3;
  heading: number;
  standId: string | null;
  runwayId: string | null;
  visible: boolean;
}

export interface RunwayOccupancy {
  runwayId: string;
  flightId: string | null;
  untilMs: number;
}

export interface SimSnapshot {
  simTimeMs: number;
  flights: Flight[];
  aircraft: AircraftMotion[];
  runways: RunwayOccupancy[];
  zoneOccupancy: ZoneOccupancy[];
  queueLive: QueueLive[];
  crowdHistory: CrowdHistoryPoint[];
  bags: BagLive[];
  belts: BeltLive[];
  bhs: BhsStage[];
  baggageKpis: BaggageKpis;
  alerts: Alert[];
  weatherNow: WeatherNow;
}

export interface SimInitPayload {
  seed: {
    meta: { simDay: string; randomSeed: number };
    flights: Flight[];
    stands: Array<{ id: string; terminal: string | null }>;
    runways: Array<{ id: string; modelName: string }>;
    zones: Zone[];
    queuePoints: QueuePoint[];
    bags: Bag[];
    belts: Belt[];
    equipment: Equipment[];
    weather: WeatherObs[];
    alerts: Alert[];
  };
  layout: SimLayout;
  taxiGraph: TaxiGraphFile | null;
  startMs: number;
}
