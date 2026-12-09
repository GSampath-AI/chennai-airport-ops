import { describe, expect, it } from 'vitest';
import type { AircraftMotion } from '@/core/sim/types';
import type { Equipment, Flight } from '@/core/schemas';
import { deriveAlerts } from './alertRules';
import { focusForAlert } from './alertFocus';
import { activeRunwayFromWind, weatherAt } from './weather';

const t = Date.parse('2026-12-09T10:00:00+05:30');

function flight(partial: Partial<Flight> & Pick<Flight, 'id'>): Flight {
  return {
    flightNo: '6E101',
    airline: '6E',
    airlineName: 'IndiGo',
    direction: 'departure',
    origin: 'MAA',
    destination: 'DEL',
    std: '2026-12-09T10:00:00+05:30',
    etd: '2026-12-09T10:00:00+05:30',
    gateId: null,
    standId: 'Stand_T1_Bay_19',
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: 'AC',
    passengerCount: 100,
    bagCount: 40,
    delayMinutes: 0,
    delayCause: null,
    ...partial,
  };
}

const xray: Equipment = {
  id: 'XRAY_T2_02',
  modelName: null,
  kind: 'xray',
  label: 'T2 Security X-ray 2',
  terminal: 'T2',
  status: 'Down',
};

describe('weather active runway', () => {
  it('picks the runway heading closest to the wind', () => {
    expect(activeRunwayFromWind(70)).toBe('07');
    expect(activeRunwayFromWind(250)).toBe('25');
    expect(activeRunwayFromWind(120)).toBe('12');
    expect(activeRunwayFromWind(300)).toBe('30');
  });

  it('flags rain from the observation at sim time', () => {
    const now = weatherAt(
      [
        {
          time: '2026-12-09T15:00:00+05:30',
          windDirDeg: 80,
          windKt: 12,
          visibilityM: 4000,
          tempC: 29,
          precipMm: 3,
          conditions: 'Rain',
          activeRunwayHint: '25',
        },
      ],
      Date.parse('2026-12-09T16:00:00+05:30'),
    );
    expect(now.rain).toBe(true);
    expect(now.activeRunway).toBe('07');
  });
});

describe('alert rules', () => {
  const empty = {
    simTimeMs: t,
    flights: [] as Flight[],
    aircraft: [] as AircraftMotion[],
    equipment: [] as Equipment[],
    zoneOccupancy: [],
    queueLive: [],
    belts: [],
    bags: [],
    weather: null,
    seedAlerts: [],
  };

  it('raises a critical equipment alert for a forced Down fault and maps a camera preset', () => {
    const alerts = deriveAlerts({ ...empty, equipment: [xray] });
    const hit = alerts.find((a) => a.type === 'equipment_down' && a.locationRef === 'XRAY_T2_02');
    expect(hit?.severity).toBe('Critical');
    const focus = focusForAlert(hit!, [xray]);
    expect(focus.presetId).toBe('terminals');
    expect(focus.relatedModule).toBe('resources');
  });

  it('raises runway incursion when two aircraft are on the same runway', () => {
    const aircraft: AircraftMotion[] = [
      {
        aircraftId: 'A',
        flightId: 'F1',
        flightNo: 'AI1',
        phase: 'Landing',
        status: 'Landed',
        position: [0, 0, 0],
        heading: 0,
        standId: null,
        runwayId: 'RWY_07_25',
        visible: true,
      },
      {
        aircraftId: 'B',
        flightId: 'F2',
        flightNo: 'AI2',
        phase: 'TakeOff',
        status: 'TakeOff',
        position: [10, 0, 0],
        heading: 0,
        standId: null,
        runwayId: 'RWY_07_25',
        visible: true,
      },
    ];
    const alerts = deriveAlerts({ ...empty, aircraft });
    const hit = alerts.find((a) => a.type === 'runway_incursion_risk');
    expect(hit?.severity).toBe('Critical');
    expect(focusForAlert(hit!, []).presetId).toBe('rwy_07_25');
  });

  it('raises a gate conflict when two flights occupy one stand', () => {
    const flights = [
      flight({ id: 'FL_A', flightNo: '6E1', status: 'AtGate' }),
      flight({ id: 'FL_B', flightNo: '6E2', status: 'Boarding' }),
    ];
    const alerts = deriveAlerts({ ...empty, flights });
    expect(alerts.some((a) => a.type === 'gate_conflict')).toBe(true);
  });

  it('includes a seed alert only after its created time', () => {
    const seed = {
      id: 'ALT_SEED_001',
      severity: 'Warning' as const,
      area: 'T2 Security',
      type: 'equipment_down' as const,
      message: 'X-ray lane 2 down',
      locationRef: 'XRAY_T2_02',
      createdAt: '2026-12-09T08:15:00+05:30',
      acknowledged: false,
      resolved: false,
      note: null,
    };
    const early = deriveAlerts({
      ...empty,
      simTimeMs: Date.parse('2026-12-09T07:00:00+05:30'),
      seedAlerts: [seed],
    });
    const later = deriveAlerts({
      ...empty,
      simTimeMs: Date.parse('2026-12-09T09:00:00+05:30'),
      seedAlerts: [seed],
    });
    expect(early.some((a) => a.id === 'ALT_SEED_001')).toBe(false);
    expect(later.some((a) => a.id === 'ALT_SEED_001')).toBe(true);
  });
});
