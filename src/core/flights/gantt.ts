import type { Flight } from '@/core/schemas';

export interface GanttBlock {
  id: string;
  flightId: string;
  flightNo: string;
  lane: string;
  startMs: number;
  endMs: number;
  conflict: boolean;
  status: string;
}

const LANDING_MS = 90_000;
const TAKEOFF_MS = 90_000;
const GATE_DWELL_MS = 45 * 60_000;

function schedMs(flight: Flight): number | null {
  if (flight.direction === 'arrival') {
    const raw = flight.eta ?? flight.sta;
    return raw ? Date.parse(raw) : null;
  }
  const raw = flight.etd ?? flight.std;
  return raw ? Date.parse(raw) : null;
}

export function runwayGanttBlocks(flights: Flight[]): GanttBlock[] {
  const blocks: GanttBlock[] = [];
  for (const f of flights) {
    if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
    const t = schedMs(f);
    if (t == null) continue;
    const lane = f.terminal === 'T2' || f.terminal === 'T4' ? 'RWY_07_25' : 'RWY_07_25';
    // Alternate some onto 12/30 for visual separation
    const use1230 = (f.id.charCodeAt(f.id.length - 1) ?? 0) % 5 === 0;
    const runway = use1230 ? 'RWY_12_30' : lane;
    if (f.direction === 'arrival') {
      blocks.push({
        id: `${f.id}_rwy`,
        flightId: f.id,
        flightNo: f.flightNo,
        lane: runway,
        startMs: t - LANDING_MS,
        endMs: t,
        conflict: false,
        status: f.status,
      });
    } else {
      blocks.push({
        id: `${f.id}_rwy`,
        flightId: f.id,
        flightNo: f.flightNo,
        lane: runway,
        startMs: t - TAKEOFF_MS,
        endMs: t,
        conflict: false,
        status: f.status,
      });
    }
  }
  return markConflicts(blocks);
}

export function gateGanttBlocks(flights: Flight[]): GanttBlock[] {
  const blocks: GanttBlock[] = [];
  for (const f of flights) {
    if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
    const stand = f.standId ?? f.gateId;
    if (!stand) continue;
    const t = schedMs(f);
    if (t == null) continue;
    const start = f.direction === 'arrival' ? t : t - GATE_DWELL_MS;
    const end = f.direction === 'arrival' ? t + GATE_DWELL_MS : t;
    blocks.push({
      id: `${f.id}_gate`,
      flightId: f.id,
      flightNo: f.flightNo,
      lane: stand,
      startMs: start,
      endMs: end,
      conflict: false,
      status: f.status,
    });
  }
  return markConflicts(blocks);
}

/** Mark overlapping blocks on the same lane. */
export function markConflicts(blocks: GanttBlock[]): GanttBlock[] {
  const byLane = new Map<string, GanttBlock[]>();
  for (const b of blocks) {
    const list = byLane.get(b.lane) ?? [];
    list.push(b);
    byLane.set(b.lane, list);
  }
  const conflictIds = new Set<string>();
  for (const list of byLane.values()) {
    const sorted = [...list].sort((a, b) => a.startMs - b.startMs);
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        if (b.startMs >= a.endMs) break;
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }
  return blocks.map((b) => ({ ...b, conflict: conflictIds.has(b.id) }));
}

export function ganttWindow(blocks: GanttBlock[], simTimeMs: number): { startMs: number; endMs: number } {
  if (blocks.length === 0) {
    return { startMs: simTimeMs - 3_600_000, endMs: simTimeMs + 3_600_000 };
  }
  const min = Math.min(...blocks.map((b) => b.startMs));
  const max = Math.max(...blocks.map((b) => b.endMs));
  const pad = 30 * 60_000;
  return {
    startMs: Math.min(min - pad, simTimeMs - 2 * 3600_000),
    endMs: Math.max(max + pad, simTimeMs + 2 * 3600_000),
  };
}
