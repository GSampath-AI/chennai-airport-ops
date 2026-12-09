import type { Flight, QueuePoint, Zone } from '@/core/schemas';
import { computeOtp } from '@/core/flights/otp';
import type { CrowdHistoryPoint, ZoneOccupancy } from '@/core/sim/crowdModel';
import { computeZoneOccupancy } from '@/core/sim/crowdModel';
import type { QueueLive } from '@/core/sim/queueModel';
import { computeQueueLive } from '@/core/sim/queueModel';

/** IST has no daylight-saving shift. */
const IST_MS = 5.5 * 60 * 60 * 1000;

export const DAY_START_HOUR = 5;
export const TREND_HOURS = 18;

export interface OverviewMetrics {
  flightsToday: number;
  movementsPerHour: number;
  onTimePct: number;
  paxNow: number;
  avgSecurityWaitMin: number;
  bagsProcessed: number;
  openAlerts: number;
}

export function dayStartMs(simDay: string): number {
  return Date.parse(`${simDay}T05:00:00+05:30`);
}

export function simDayFromMs(simTimeMs: number): string {
  const local = new Date(simTimeMs + IST_MS);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, '0');
  const d = String(local.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Passengers currently in monitored zones — same sum as the Terminal page. */
export function passengersNow(occupancy: Array<{ headcount: number }>): number {
  return occupancy.reduce((s, z) => s + z.headcount, 0);
}

/** Mean wait across security lanes — same figure as the Queues “Security wait” tile. */
export function avgSecurityWait(queues: Array<Pick<QueueLive, 'kind' | 'waitMin'>>): number {
  const security = queues.filter((q) => q.kind === 'security');
  if (security.length === 0) return 0;
  const mean = security.reduce((s, q) => s + q.waitMin, 0) / security.length;
  return Math.round(mean * 10) / 10;
}

export function openAlertCount(alerts: Array<{ resolved: boolean }>): number {
  return alerts.filter((a) => !a.resolved).length;
}

function movementMs(flight: Flight): number | null {
  const raw = flight.direction === 'arrival' ? (flight.eta ?? flight.sta) : (flight.etd ?? flight.std);
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? t : null;
}

/** Arrivals and departures scheduled in the clock hour that contains simTime. */
export function movementsInHour(flights: Flight[], simTimeMs: number): number {
  const local = simTimeMs + IST_MS;
  const hourStart = Math.floor(local / 3600_000) * 3600_000 - IST_MS;
  const hourEnd = hourStart + 3600_000;
  let n = 0;
  for (const f of flights) {
    if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
    const t = movementMs(f);
    if (t != null && t >= hourStart && t < hourEnd) n += 1;
  }
  return n;
}

export function computeOverviewMetrics(input: {
  flights: Flight[];
  occupancy: ZoneOccupancy[];
  queues: QueueLive[];
  bagsProcessed: number;
  alerts: Array<{ resolved: boolean }>;
  simTimeMs: number;
}): OverviewMetrics {
  return {
    flightsToday: input.flights.length,
    movementsPerHour: movementsInHour(input.flights, input.simTimeMs),
    onTimePct: computeOtp(input.flights).onTimePct,
    paxNow: passengersNow(input.occupancy),
    avgSecurityWaitMin: avgSecurityWait(input.queues),
    bagsProcessed: input.bagsProcessed,
    openAlerts: openAlertCount(input.alerts),
  };
}

export function movementSeries(flights: Flight[], startMs: number, hours = TREND_HOURS): number[] {
  const bins = Array.from({ length: hours }, () => 0);
  for (const f of flights) {
    if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
    const t = movementMs(f);
    if (t == null) continue;
    const slot = Math.floor((t - startMs) / 3600_000);
    if (slot >= 0 && slot < hours) bins[slot] += 1;
  }
  return bins;
}

export function onTimeSeries(flights: Flight[], startMs: number, hours = TREND_HOURS): number[] {
  const bins: Flight[][] = Array.from({ length: hours }, () => []);
  for (const f of flights) {
    const t = movementMs(f);
    if (t == null) continue;
    const slot = Math.floor((t - startMs) / 3600_000);
    if (slot >= 0 && slot < hours) bins[slot]!.push(f);
  }
  return bins.map((group) => (group.length === 0 ? 0 : computeOtp(group).onTimePct));
}

export function paxSeries(history: CrowdHistoryPoint[]): number[] {
  return history.map((p) =>
    Object.values(p.totalsByTerminal).reduce((s, n) => s + n, 0),
  );
}

export function securityWaitSeries(
  queuePoints: QueuePoint[],
  zones: Zone[],
  flights: Flight[],
  startMs: number,
  hours = TREND_HOURS,
): number[] {
  const security = queuePoints.filter((q) => q.kind === 'security');
  if (security.length === 0 || zones.length === 0) return Array.from({ length: hours }, () => 0);
  return Array.from({ length: hours }, (_, h) => {
    const t = startMs + h * 3600_000;
    const occ: ZoneOccupancy[] = computeZoneOccupancy(zones, flights, t).map((z) => ({
      ...z,
      forecast15: 0,
      forecast60: 0,
    }));
    return avgSecurityWait(computeQueueLive(security, flights, occ, t));
  });
}

const PROCESSED = new Set(['OnBelt', 'Collected', 'Loaded', 'InFlight', 'Unloaded']);

/** Bags that have reached a processed status before the end of each hour. */
export function bagsProcessedSeries(
  bags: Array<{ history: Array<{ status: string; at: string }> }>,
  startMs: number,
  hours = TREND_HOURS,
): number[] {
  const firstProcessed = bags.map((bag) => {
    let earliest = Number.POSITIVE_INFINITY;
    for (const h of bag.history) {
      if (!PROCESSED.has(h.status)) continue;
      const t = Date.parse(h.at);
      if (Number.isFinite(t) && t < earliest) earliest = t;
    }
    return earliest;
  });
  return Array.from({ length: hours }, (_, h) => {
    const end = startMs + (h + 1) * 3600_000;
    return firstProcessed.filter((t) => t < end).length;
  });
}

/** Replace the current hour with the live total and clear later hours. */
export function stampLive(series: number[], startMs: number, nowMs: number, live: number): number[] {
  const slot = Math.floor((nowMs - startMs) / 3600_000);
  const next = series.slice();
  if (slot >= 0 && slot < next.length) next[slot] = live;
  for (let i = slot + 1; i < next.length; i++) next[i] = 0;
  return next;
}
