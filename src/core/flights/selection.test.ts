import { describe, expect, it } from 'vitest';
import type { Flight } from '@/core/schemas';
import type { AircraftMotion } from '@/core/sim/types';
import { flightForStand } from './selection';

const flight: Flight = {
  id: 'FL_1',
  flightNo: '6E101',
  airline: '6E',
  airlineName: 'IndiGo',
  direction: 'arrival',
  origin: 'BLR',
  destination: 'MAA',
  gateId: 'GATE_T1_19',
  standId: 'Stand_T1_Bay_19',
  terminal: 'T1',
  status: 'AtGate',
  aircraftId: 'AC_1',
  passengerCount: 100,
  bagCount: 40,
  delayMinutes: 0,
  delayCause: null,
};

describe('flightForStand', () => {
  it('prefers motion-linked flight', () => {
    const motions: AircraftMotion[] = [
      {
        aircraftId: 'AC_1',
        flightId: 'FL_1',
        flightNo: '6E101',
        phase: 'AtGate',
        status: 'AtGate',
        position: [0, 0, 0],
        heading: 0,
        standId: 'Stand_T1_Bay_19',
        runwayId: null,
        visible: true,
      },
    ];
    expect(flightForStand([flight], motions, 'Stand_T1_Bay_19')?.id).toBe('FL_1');
  });

  it('falls back to schedule stand assignment', () => {
    expect(flightForStand([flight], [], 'Stand_T1_Bay_19')?.flightNo).toBe('6E101');
  });
});
