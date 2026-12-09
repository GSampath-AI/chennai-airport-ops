import { describe, expect, it } from 'vitest';
import type { Bag, Belt, Flight } from '@/core/schemas';
import {
  assignBeltId,
  computeBaggageState,
  findBags,
} from './baggageModel';
import { PHASE_MS } from './flightLifecycle';

function flight(partial: Partial<Flight> & Pick<Flight, 'id' | 'direction'>): Flight {
  const t = '2026-12-09T10:00:00+05:30';
  return {
    flightNo: '6E101',
    airline: '6E',
    airlineName: 'IndiGo',
    origin: partial.direction === 'arrival' ? 'DEL' : 'MAA',
    destination: partial.direction === 'arrival' ? 'MAA' : 'DEL',
    sta: partial.direction === 'arrival' ? t : undefined,
    eta: partial.direction === 'arrival' ? t : undefined,
    std: partial.direction === 'departure' ? t : undefined,
    etd: partial.direction === 'departure' ? t : undefined,
    gateId: 'G1',
    standId: 'Stand_T1_Bay_19',
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: 'AC1',
    passengerCount: 150,
    bagCount: 100,
    delayMinutes: 0,
    delayCause: null,
    ...partial,
  };
}

const belts: Belt[] = [
  {
    id: 'BELT_T1_01',
    label: 'T1 Belt 1',
    terminal: 'T1',
    poiRef: 'poi1',
    currentFlightId: null,
  },
  {
    id: 'BELT_T1_02',
    label: 'T1 Belt 2',
    terminal: 'T1',
    poiRef: 'poi2',
    currentFlightId: null,
  },
];

function bag(id: string, flightId: string, tag: string, status: Bag['status'] = 'CheckedIn'): Bag {
  return {
    id,
    tag,
    flightId,
    status,
    beltId: null,
    history: [{ status: 'CheckedIn', at: '2026-12-09T05:00:00+05:30' }],
  };
}

describe('baggage model', () => {
  it('assigns a stable belt per arrival flight in its terminal', () => {
    const a = assignBeltId('FL_A', 'T1', belts);
    const b = assignBeltId('FL_A', 'T1', belts);
    const c = assignBeltId('FL_B', 'T1', belts);
    expect(a).toBe(b);
    expect(a).toMatch(/^BELT_T1_/);
    expect(c).toMatch(/^BELT_T1_/);
  });

  it('builds full history when searching an arrival bag after delivery', () => {
    const fl = flight({ id: 'FL_ARR', direction: 'arrival' });
    // Pick ids whose hash avoids special statuses
    const bags = [
      bag('BAG_NORMAL_A', 'FL_ARR', 'MAA10000001'),
      bag('BAG_NORMAL_B', 'FL_ARR', 'MAA10000002'),
    ];
    const eta = Date.parse(fl.eta!);
    const afterLast = eta + PHASE_MS.taxiIn + 55 * 60_000;
    const state = computeBaggageState(bags, belts, [fl], afterLast);
    const hits = findBags(state.bags, 'MAA10000001');
    expect(hits.length).toBe(1);
    const histStatuses = hits[0]!.history.map((h) => h.status);
    expect(hits[0]!.history.length).toBeGreaterThanOrEqual(3);
    if (hits[0]!.status !== 'Mishandled' && hits[0]!.status !== 'Hold') {
      expect(histStatuses).toContain('Unloaded');
      expect(histStatuses.some((s) => s === 'OnBelt' || s === 'Collected')).toBe(true);
    }
  });

  it('shows arriving flight on the assigned belt during delivery window', () => {
    const fl = flight({ id: 'FL_ARR2', direction: 'arrival', flightNo: 'AI501' });
    const bags = Array.from({ length: 5 }, (_, i) =>
      bag(`BAG_BELT_${i}`, 'FL_ARR2', `MAA2000000${i}`),
    );
    const eta = Date.parse(fl.eta!);
    const midDelivery = eta + PHASE_MS.taxiIn + 18 * 60_000;
    const state = computeBaggageState(bags, belts, [fl], midDelivery);
    const beltId = assignBeltId('FL_ARR2', 'T1', belts);
    const belt = state.belts.find((b) => b.id === beltId)!;
    expect(belt.currentFlightId).toBe('FL_ARR2');
    expect(belt.currentFlightNo).toBe('AI501');
    expect(belt.firstBagMs).not.toBeNull();
    expect(belt.lastBagMs).not.toBeNull();
    expect(belt.bagsTotal).toBe(5);
  });

  it('is deterministic for the same inputs', () => {
    const fl = flight({ id: 'FL_D', direction: 'departure' });
    const bags = [
      bag('BAG_D1', 'FL_D', 'MAA30000001'),
      bag('BAG_D2', 'FL_D', 'MAA30000002'),
    ];
    const t = Date.parse('2026-12-09T09:30:00+05:30');
    const a = computeBaggageState(bags, belts, [fl], t);
    const b = computeBaggageState(bags, belts, [fl], t);
    expect(a).toEqual(b);
  });

  it('advances departure bags toward Loaded before STD', () => {
    const fl = flight({ id: 'FL_DEP', direction: 'departure' });
    const bags = [bag('BAG_DEP_NORMAL_44', 'FL_DEP', 'MAA40000044')];
    const std = Date.parse(fl.std!);
    const nearStd = std - 20 * 60_000;
    const state = computeBaggageState(bags, belts, [fl], nearStd);
    expect(['Loaded', 'Sorting', 'InFlight', 'Rush', 'Hold', 'Mishandled']).toContain(
      state.bags[0]!.status,
    );
  });
});
