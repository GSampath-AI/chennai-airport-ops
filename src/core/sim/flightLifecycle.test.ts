import { describe, expect, it } from 'vitest';
import type { Flight } from '@/core/schemas';
import {
  idealWindows,
  phaseAt,
  phaseToStatus,
  applyRunwayDelay,
  PHASE_MS,
} from './flightLifecycle';

function arrival(eta: string): Flight {
  return {
    id: 'FL_1',
    flightNo: '6E100',
    airline: '6E',
    airlineName: 'IndiGo',
    direction: 'arrival',
    origin: 'BLR',
    destination: 'MAA',
    eta,
    sta: eta,
    gateId: 'GATE_T1_19',
    standId: 'Stand_T1_Bay_19',
    terminal: 'T1',
    status: 'Inbound',
    aircraftId: 'AC_1',
    passengerCount: 150,
    bagCount: 100,
    delayMinutes: 0,
    delayCause: null,
  };
}

describe('flight lifecycle', () => {
  it('moves Inbound → Landing → TaxiIn → AtGate around ETA', () => {
    const eta = '2026-12-09T10:00:00+05:30';
    const etaMs = Date.parse(eta);
    const windows = idealWindows(arrival(eta));

    expect(phaseAt(windows, etaMs - PHASE_MS.landing - 60_000)).toBe('Inbound');
    expect(phaseAt(windows, etaMs - 30_000)).toBe('Landing');
    expect(phaseAt(windows, etaMs + 60_000)).toBe('TaxiIn');
    expect(phaseAt(windows, etaMs + PHASE_MS.taxiIn + 60_000)).toBe('AtGate');
  });

  it('maps Landing phase to Landed status', () => {
    expect(phaseToStatus('Landing')).toBe('Landed');
    expect(phaseToStatus('TaxiIn')).toBe('TaxiIn');
  });

  it('shifts taxi/gate after runway delay on landing', () => {
    const windows = idealWindows(arrival('2026-12-09T10:00:00+05:30'));
    const delayed = applyRunwayDelay(windows, 'Landing', 120_000);
    const land = delayed.find((w) => w.phase === 'Landing')!;
    const taxi = delayed.find((w) => w.phase === 'TaxiIn')!;
    const idealLand = windows.find((w) => w.phase === 'Landing')!;
    expect(land.startMs - idealLand.startMs).toBe(120_000);
    expect(taxi.startMs).toBe(land.endMs);
  });
});
