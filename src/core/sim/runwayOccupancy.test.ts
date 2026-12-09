import { describe, expect, it } from 'vitest';
import {
  assignRunwaySlots,
  hasRunwayConflict,
  type RunwayEvent,
} from './runwayOccupancy';

describe('runway occupancy', () => {
  it('never overlaps two aircraft on the same runway', () => {
    const events: RunwayEvent[] = [
      {
        flightId: 'A',
        runwayId: 'RWY_07_25',
        kind: 'Landing',
        preferredStartMs: 1000,
        durationMs: 500,
      },
      {
        flightId: 'B',
        runwayId: 'RWY_07_25',
        kind: 'TakeOff',
        preferredStartMs: 1200,
        durationMs: 500,
      },
      {
        flightId: 'C',
        runwayId: 'RWY_07_25',
        kind: 'Landing',
        preferredStartMs: 1300,
        durationMs: 500,
      },
    ];
    const slots = assignRunwaySlots(events, ['RWY_07_25']);
    expect(hasRunwayConflict(slots)).toBe(false);
    expect(slots.find((s) => s.flightId === 'B')!.delayMs).toBeGreaterThan(0);
  });

  it('is deterministic for equal preferred times (sort by flightId)', () => {
    const events: RunwayEvent[] = [
      {
        flightId: 'FL_B',
        runwayId: 'RWY_07_25',
        kind: 'Landing',
        preferredStartMs: 5000,
        durationMs: 1000,
      },
      {
        flightId: 'FL_A',
        runwayId: 'RWY_07_25',
        kind: 'Landing',
        preferredStartMs: 5000,
        durationMs: 1000,
      },
    ];
    const a = assignRunwaySlots(events, ['RWY_07_25']);
    const b = assignRunwaySlots(events, ['RWY_07_25']);
    expect(a).toEqual(b);
    expect(a[0]!.flightId).toBe('FL_A');
    expect(a[1]!.startMs).toBe(a[0]!.endMs);
  });
});
