import { describe, expect, it } from 'vitest';
import type { Flight } from '@/core/schemas';
import { computeOtp } from './otp';

function flight(partial: Partial<Flight> & Pick<Flight, 'id' | 'delayMinutes' | 'status'>): Flight {
  return {
    flightNo: '6E1',
    airline: '6E',
    airlineName: 'IndiGo',
    direction: 'departure',
    origin: 'MAA',
    destination: 'BLR',
    gateId: null,
    standId: null,
    terminal: 'T1',
    aircraftId: 'AC_1',
    passengerCount: 100,
    bagCount: 50,
    delayCause: partial.delayCause ?? null,
    ...partial,
  };
}

describe('computeOtp', () => {
  it('computes on-time percentage and average delay', () => {
    const stats = computeOtp([
      flight({ id: '1', delayMinutes: 0, status: 'Departed' }),
      flight({ id: '2', delayMinutes: 20, status: 'Delayed', delayCause: 'ATC' }),
      flight({ id: '3', delayMinutes: 5, status: 'Boarding' }),
      flight({ id: '4', delayMinutes: 0, status: 'Cancelled' }),
    ]);
    expect(stats.totalEligible).toBe(3);
    expect(stats.delayed).toBe(1);
    expect(stats.onTimePct).toBeCloseTo(66.7, 0);
    expect(stats.cancelled).toBe(1);
    expect(stats.delayCauses[0]?.cause).toBe('ATC');
  });
});
