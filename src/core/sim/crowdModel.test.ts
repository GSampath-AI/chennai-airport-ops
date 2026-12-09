import { describe, expect, it } from 'vitest';
import type { Flight, Zone } from '@/core/schemas';
import { computeZoneOccupancy, presenceCurve } from './crowdModel';

const zone: Zone = {
  id: 'T1_CI',
  modelName: 'T1_CI',
  terminal: 'T1',
  level: 'L2',
  floor: 'T1_L2_Departure',
  label: 'Check-in',
  areaM2: 700,
  function: 'Check_In',
  capacity: 500,
  centroid: null,
};

function dep(hour: number, pax = 200): Flight {
  const t = `2026-12-09T${String(hour).padStart(2, '0')}:00:00+05:30`;
  return {
    id: `FL_${hour}`,
    flightNo: `6E${hour}`,
    airline: '6E',
    airlineName: 'IndiGo',
    direction: 'departure',
    origin: 'MAA',
    destination: 'BLR',
    std: t,
    etd: t,
    gateId: null,
    standId: null,
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: 'AC_1',
    passengerCount: pax,
    bagCount: 80,
    delayMinutes: 0,
    delayCause: null,
  };
}

describe('crowd model', () => {
  it('presenceCurve peaks at the peak minute', () => {
    expect(presenceCurve(100, 30, 100, 180)).toBe(1);
    expect(presenceCurve(20, 30, 100, 180)).toBe(0);
    expect(presenceCurve(200, 30, 100, 180)).toBe(0);
  });

  it('builds crowd before departure and clears after', () => {
    const flight = dep(12);
    const std = Date.parse('2026-12-09T12:00:00+05:30');
    const beforePeak = computeZoneOccupancy([zone], [flight], std - 100 * 60_000)[0]!;
    const after = computeZoneOccupancy([zone], [flight], std + 30 * 60_000)[0]!;
    const early = computeZoneOccupancy([zone], [flight], std - 200 * 60_000)[0]!;
    expect(beforePeak.headcount).toBeGreaterThan(early.headcount);
    expect(beforePeak.headcount).toBeGreaterThan(after.headcount);
    expect(after.headcount).toBeLessThan(20);
  });
});
