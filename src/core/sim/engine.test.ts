import { describe, expect, it } from 'vitest';
import type { Flight } from '@/core/schemas';
import { computeSnapshotAt } from './engine';
import { buildDefaultLayout } from './layout';
import type { SimInitPayload } from './types';

function makeFlight(id: string, direction: 'arrival' | 'departure', hour: number): Flight {
  const t = `2026-12-09T${String(hour).padStart(2, '0')}:00:00+05:30`;
  return {
    id,
    flightNo: `6E${id.slice(-3)}`,
    airline: '6E',
    airlineName: 'IndiGo',
    direction,
    origin: direction === 'arrival' ? 'DEL' : 'MAA',
    destination: direction === 'arrival' ? 'MAA' : 'DEL',
    sta: direction === 'arrival' ? t : undefined,
    eta: direction === 'arrival' ? t : undefined,
    std: direction === 'departure' ? t : undefined,
    etd: direction === 'departure' ? t : undefined,
    gateId: null,
    standId: 'Stand_T1_Bay_19',
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: `AC_${id}`,
    passengerCount: 120,
    bagCount: 80,
    delayMinutes: 0,
    delayCause: null,
  };
}

function payload(): SimInitPayload {
  const stands = ['Stand_T1_Bay_19', 'Stand_T1_Bay_20'];
  return {
    seed: {
      meta: { simDay: '2026-12-09', randomSeed: 42 },
      flights: [
        makeFlight('FL_001', 'arrival', 10),
        makeFlight('FL_002', 'arrival', 10),
        makeFlight('FL_003', 'departure', 11),
      ],
      stands: stands.map((id) => ({ id, terminal: 'T1' })),
      runways: [
        { id: 'RWY_07_25', modelName: 'Runway_07_25' },
        { id: 'RWY_12_30', modelName: 'Runway_12_30' },
      ],
      zones: [
        {
          id: 'T1_L2_Departure_Z002',
          modelName: 'T1_L2_Departure_Z002',
          terminal: 'T1',
          level: 'L2',
          floor: 'T1_L2_Departure',
          label: 'T1 Check In',
          areaM2: 720,
          function: 'Check_In',
          capacity: 600,
          centroid: null,
        },
      ],
      queuePoints: [
        {
          id: 'CI_T1_01',
          kind: 'check_in',
          label: 'T1 Check-in',
          terminal: 'T1',
          locationRef: 'x',
          openLanes: 6,
          serviceRatePerMin: 1.1,
          targetWaitMin: 15,
          centroid: null,
        },
      ],
      bags: [],
      belts: [
        {
          id: 'BELT_T1_01',
          label: 'T1 Belt 1',
          terminal: 'T1',
          poiRef: null,
          currentFlightId: null,
        },
      ],
      equipment: [],
      weather: [],
      alerts: [],
    },
    layout: buildDefaultLayout(stands),
    taxiGraph: null,
    startMs: Date.parse('2026-12-09T06:00:00+05:30'),
  };
}

describe('SimEngine determinism', () => {
  it('returns identical snapshots for the same seek time', () => {
    const p = payload();
    const t = Date.parse('2026-12-09T09:59:30+05:30');
    const a = computeSnapshotAt(p, t);
    const b = computeSnapshotAt(p, t);
    expect(a).toEqual(b);
  });

  it('places an arrival on/near the runway around ETA', () => {
    const p = payload();
    const t = Date.parse('2026-12-09T09:59:40+05:30');
    const snap = computeSnapshotAt(p, t);
    const moving = snap.aircraft.filter((a) => a.flightId === 'FL_001');
    expect(moving.length).toBe(1);
    expect(['Landing', 'Inbound', 'TaxiIn']).toContain(moving[0]!.phase);
    expect(moving[0]!.position[0]).not.toBeNaN();
  });

  it('occupies at most one flight per runway in the snapshot', () => {
    const p = payload();
    const t = Date.parse('2026-12-09T09:59:40+05:30');
    const snap = computeSnapshotAt(p, t);
    const busy = snap.runways.filter((r) => r.flightId);
    const ids = new Set(busy.map((r) => r.runwayId));
    expect(ids.size).toBe(busy.length);
  });
});
