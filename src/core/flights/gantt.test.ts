import { describe, expect, it } from 'vitest';
import type { Flight } from '@/core/schemas';
import { gateGanttBlocks, markConflicts } from './gantt';

function dep(id: string, stand: string, hour: number, min: number): Flight {
  const t = `2026-12-09T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00+05:30`;
  return {
    id,
    flightNo: id,
    airline: '6E',
    airlineName: 'IndiGo',
    direction: 'departure',
    origin: 'MAA',
    destination: 'DEL',
    std: t,
    etd: t,
    gateId: stand,
    standId: stand,
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: `AC_${id}`,
    passengerCount: 100,
    bagCount: 40,
    delayMinutes: 0,
    delayCause: null,
  };
}

describe('gate gantt conflicts', () => {
  it('flags overlapping stand allocations', () => {
    const blocks = gateGanttBlocks([
      dep('A', 'Stand_T1_Bay_19', 10, 0),
      dep('B', 'Stand_T1_Bay_19', 10, 20),
    ]);
    expect(blocks.every((b) => b.conflict)).toBe(true);
  });

  it('markConflicts is pure', () => {
    const input = [
      {
        id: '1',
        flightId: 'A',
        flightNo: 'A',
        lane: 'X',
        startMs: 0,
        endMs: 10,
        conflict: false,
        status: 'Scheduled',
      },
      {
        id: '2',
        flightId: 'B',
        flightNo: 'B',
        lane: 'X',
        startMs: 5,
        endMs: 15,
        conflict: false,
        status: 'Scheduled',
      },
    ];
    expect(markConflicts(input).filter((b) => b.conflict)).toHaveLength(2);
  });
});
