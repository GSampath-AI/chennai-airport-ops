import type { Flight, Zone } from '@/core/schemas';

export type CrowdLevel = 'green' | 'amber' | 'red';

export interface ZoneOccupancy {
  zoneId: string;
  modelName: string;
  terminal: 'T1' | 'T2' | 'T4';
  label: string;
  function: string | null;
  headcount: number;
  capacity: number;
  occupancyPct: number;
  level: CrowdLevel;
  forecast15: number;
  forecast60: number;
}

export interface CrowdHistoryPoint {
  timeMs: number;
  totalsByTerminal: Record<string, number>;
  byZone: Record<string, number>;
}

/** Triangular presence curve: 0 outside [start,end], peaks at peak. */
export function presenceCurve(tMin: number, start: number, peak: number, end: number): number {
  if (tMin <= start || tMin >= end) return 0;
  if (tMin === peak) return 1;
  if (tMin < peak) return (tMin - start) / Math.max(1, peak - start);
  return (end - tMin) / Math.max(1, end - peak);
}

function levelFor(pct: number): CrowdLevel {
  if (pct > 85) return 'red';
  if (pct >= 60) return 'amber';
  return 'green';
}

function zoneShare(fn: string | null, direction: 'arrival' | 'departure'): number {
  if (!fn) return 0.05;
  if (direction === 'departure') {
    switch (fn) {
      case 'Check_In':
        return 0.35;
      case 'Security':
        return 0.3;
      case 'Food_Court':
        return 0.15;
      case 'Immigration':
        return 0.12;
      default:
        return 0.05;
    }
  }
  switch (fn) {
    case 'Arrivals_Hall':
      return 0.45;
    case 'Immigration':
      return 0.4;
    default:
      return 0.1;
  }
}

function contribForFlight(flight: Flight, zone: Zone, simTimeMs: number): number {
  if (flight.status === 'Cancelled' || flight.status === 'Diverted') return 0;
  if (flight.terminal !== zone.terminal) return 0;
  const fn = zone.function;
  const pax = flight.passengerCount;

  if (flight.direction === 'departure') {
    const std = Date.parse(flight.etd ?? flight.std ?? '');
    if (!Number.isFinite(std)) return 0;
    const minsTo = (std - simTimeMs) / 60_000;
    let curve = 0;
    if (fn === 'Check_In') curve = presenceCurve(minsTo, 30, 100, 180);
    else if (fn === 'Security') curve = presenceCurve(minsTo, 20, 70, 130);
    else if (fn === 'Food_Court') curve = presenceCurve(minsTo, 15, 50, 100);
    else if (fn === 'Immigration') curve = presenceCurve(minsTo, 15, 55, 110);
    else curve = presenceCurve(minsTo, 20, 60, 140) * 0.3;
    return pax * zoneShare(fn, 'departure') * curve;
  }

  const eta = Date.parse(flight.eta ?? flight.sta ?? '');
  if (!Number.isFinite(eta)) return 0;
  const minsAfter = (simTimeMs - eta) / 60_000;
  let curve = 0;
  if (fn === 'Arrivals_Hall') curve = presenceCurve(minsAfter, -5, 15, 55);
  else if (fn === 'Immigration') curve = presenceCurve(minsAfter, 0, 12, 40);
  else curve = presenceCurve(minsAfter, 0, 10, 35) * 0.25;
  return pax * zoneShare(fn, 'arrival') * curve;
}

export function computeZoneOccupancy(
  zones: Zone[],
  flights: Flight[],
  simTimeMs: number,
): Omit<ZoneOccupancy, 'forecast15' | 'forecast60'>[] {
  return zones.map((z) => {
    let headcount = 0;
    for (const f of flights) headcount += contribForFlight(f, z, simTimeMs);
    headcount = Math.round(headcount);
    const occupancyPct = z.capacity > 0 ? (headcount / z.capacity) * 100 : 0;
    return {
      zoneId: z.id,
      modelName: z.modelName,
      terminal: z.terminal,
      label: z.label,
      function: z.function,
      headcount,
      capacity: z.capacity,
      occupancyPct: Math.round(occupancyPct * 10) / 10,
      level: levelFor(occupancyPct),
    };
  });
}

export function computeCrowdState(
  zones: Zone[],
  flights: Flight[],
  simTimeMs: number,
): ZoneOccupancy[] {
  const now = computeZoneOccupancy(zones, flights, simTimeMs);
  const f15 = computeZoneOccupancy(zones, flights, simTimeMs + 15 * 60_000);
  const f60 = computeZoneOccupancy(zones, flights, simTimeMs + 60 * 60_000);
  return now.map((z, i) => ({
    ...z,
    forecast15: f15[i]!.headcount,
    forecast60: f60[i]!.headcount,
  }));
}

/** Hourly samples across the sim day for sparkline / history chart. */
export function computeCrowdHistory(
  zones: Zone[],
  flights: Flight[],
  dayStartMs: number,
  hours = 18,
): CrowdHistoryPoint[] {
  const points: CrowdHistoryPoint[] = [];
  for (let h = 0; h < hours; h++) {
    const timeMs = dayStartMs + h * 3600_000;
    const occ = computeZoneOccupancy(zones, flights, timeMs);
    const byZone: Record<string, number> = {};
    const totalsByTerminal: Record<string, number> = { T1: 0, T2: 0, T4: 0 };
    for (const z of occ) {
      byZone[z.zoneId] = z.headcount;
      totalsByTerminal[z.terminal] = (totalsByTerminal[z.terminal] ?? 0) + z.headcount;
    }
    points.push({ timeMs, byZone, totalsByTerminal });
  }
  return points;
}
