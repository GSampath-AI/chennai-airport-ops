import type { Flight } from '@/core/schemas';
import { PHASE_MS, idealWindows } from './flightLifecycle';

export interface RunwayEvent {
  flightId: string;
  runwayId: string;
  kind: 'Landing' | 'TakeOff';
  preferredStartMs: number;
  durationMs: number;
}

export interface AssignedSlot {
  flightId: string;
  runwayId: string;
  kind: 'Landing' | 'TakeOff';
  startMs: number;
  endMs: number;
  delayMs: number;
}

/** One aircraft on a runway at a time — greedy earliest-fit, stable sort by time then flightId. */
export function assignRunwaySlots(
  events: RunwayEvent[],
  runwayIds: string[],
): AssignedSlot[] {
  const byRunway = new Map<string, AssignedSlot[]>();
  for (const id of runwayIds) byRunway.set(id, []);

  const sorted = [...events].sort((a, b) => {
    if (a.preferredStartMs !== b.preferredStartMs) return a.preferredStartMs - b.preferredStartMs;
    return a.flightId.localeCompare(b.flightId);
  });

  const out: AssignedSlot[] = [];

  for (const ev of sorted) {
    const runwayId = pickRunway(ev, runwayIds, byRunway);
    const list = byRunway.get(runwayId)!;
    let start = ev.preferredStartMs;
    for (const existing of list) {
      if (start < existing.endMs && start + ev.durationMs > existing.startMs) {
        start = existing.endMs;
      }
    }
    // re-check after bump (sequential occupancy)
    for (const existing of list) {
      if (start < existing.endMs && start + ev.durationMs > existing.startMs) {
        start = Math.max(start, existing.endMs);
      }
    }
    const slot: AssignedSlot = {
      flightId: ev.flightId,
      runwayId,
      kind: ev.kind,
      startMs: start,
      endMs: start + ev.durationMs,
      delayMs: Math.max(0, start - ev.preferredStartMs),
    };
    list.push(slot);
    list.sort((a, b) => a.startMs - b.startMs);
    out.push(slot);
  }

  return out;
}

function pickRunway(
  ev: RunwayEvent,
  runwayIds: string[],
  byRunway: Map<string, AssignedSlot[]>,
): string {
  if (runwayIds.includes(ev.runwayId)) return ev.runwayId;
  // Prefer least-loaded runway for unassigned preference
  let best = runwayIds[0]!;
  let bestEnd = Number.POSITIVE_INFINITY;
  for (const id of runwayIds) {
    const list = byRunway.get(id) ?? [];
    const last = list[list.length - 1];
    const end = last?.endMs ?? 0;
    if (end < bestEnd) {
      bestEnd = end;
      best = id;
    }
  }
  return best;
}

export function preferredRunwayForFlight(
  _flight: Flight,
  activeHint: '07' | '25' | '12' | '30' = '07',
): string {
  void _flight;
  if (activeHint === '12' || activeHint === '30') return 'RWY_12_30';
  return 'RWY_07_25';
}

export function collectRunwayEvents(flights: Flight[], activeHint: '07' | '25' | '12' | '30' = '07'): RunwayEvent[] {
  const events: RunwayEvent[] = [];
  for (const f of flights) {
    if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
    const windows = idealWindows(f);
    const runwayId = preferredRunwayForFlight(f, activeHint);
    if (f.direction === 'arrival') {
      const land = windows.find((w) => w.phase === 'Landing');
      if (land) {
        events.push({
          flightId: f.id,
          runwayId,
          kind: 'Landing',
          preferredStartMs: land.startMs,
          durationMs: PHASE_MS.landing,
        });
      }
    } else {
      const takeoff = windows.find((w) => w.phase === 'TakeOff');
      if (takeoff) {
        events.push({
          flightId: f.id,
          runwayId,
          kind: 'TakeOff',
          preferredStartMs: takeoff.startMs,
          durationMs: PHASE_MS.takeoff,
        });
      }
    }
  }
  return events;
}

/** True if two occupancy intervals overlap on the same runway. */
export function hasRunwayConflict(slots: AssignedSlot[]): boolean {
  const byRunway = new Map<string, AssignedSlot[]>();
  for (const s of slots) {
    const list = byRunway.get(s.runwayId) ?? [];
    list.push(s);
    byRunway.set(s.runwayId, list);
  }
  for (const list of byRunway.values()) {
    const sorted = [...list].sort((a, b) => a.startMs - b.startMs);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i]!.startMs < sorted[i - 1]!.endMs) return true;
    }
  }
  return false;
}
