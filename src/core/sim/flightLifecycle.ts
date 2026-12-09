import type { Flight, FlightStatus } from '@/core/schemas';
import type { LifecyclePhase } from './types';

/** Durations in milliseconds for each ops segment (deterministic). */
export const PHASE_MS = {
  inbound: 12 * 60_000,
  landing: 90_000,
  taxiIn: 7 * 60_000,
  turnaroundMin: 35 * 60_000,
  boarding: 25 * 60_000,
  pushback: 2 * 60_000,
  taxiOut: 8 * 60_000,
  takeoff: 90_000,
} as const;

export function phaseToStatus(phase: LifecyclePhase): FlightStatus {
  switch (phase) {
    case 'Landing':
      return 'Landed';
    case 'TakeOff':
      return 'TakeOff';
    default:
      return phase;
  }
}

export function scheduledArrivalMs(flight: Flight): number | null {
  const raw = flight.eta ?? flight.sta;
  return raw ? Date.parse(raw) : null;
}

export function scheduledDepartureMs(flight: Flight): number | null {
  const raw = flight.etd ?? flight.std;
  return raw ? Date.parse(raw) : null;
}

export interface PhaseWindow {
  phase: LifecyclePhase;
  startMs: number;
  endMs: number;
}

/**
 * Ideal (pre-runway-queue) windows for a flight.
 * Runway allocator may shift Landing / TakeOff later; taxi segments follow.
 */
export function idealWindows(flight: Flight): PhaseWindow[] {
  if (flight.status === 'Cancelled' || flight.status === 'Diverted') {
    const t0 = scheduledArrivalMs(flight) ?? scheduledDepartureMs(flight) ?? 0;
    return [{ phase: flight.status, startMs: t0 - 86_400_000, endMs: t0 + 86_400_000 }];
  }

  if (flight.direction === 'arrival') {
    const eta = scheduledArrivalMs(flight);
    if (eta == null) return [{ phase: 'Scheduled', startMs: 0, endMs: Number.MAX_SAFE_INTEGER }];
    const landStart = eta - PHASE_MS.landing;
    const inboundStart = landStart - PHASE_MS.inbound;
    const taxiStart = eta;
    const gateStart = eta + PHASE_MS.taxiIn;
    return [
      { phase: 'Inbound', startMs: inboundStart, endMs: landStart },
      { phase: 'Landing', startMs: landStart, endMs: eta },
      { phase: 'TaxiIn', startMs: taxiStart, endMs: gateStart },
      { phase: 'AtGate', startMs: gateStart, endMs: gateStart + PHASE_MS.turnaroundMin },
    ];
  }

  const etd = scheduledDepartureMs(flight);
  if (etd == null) return [{ phase: 'Scheduled', startMs: 0, endMs: Number.MAX_SAFE_INTEGER }];
  const takeoffStart = etd - PHASE_MS.takeoff;
  const taxiStart = takeoffStart - PHASE_MS.taxiOut;
  const pushStart = taxiStart - PHASE_MS.pushback;
  const boardStart = pushStart - PHASE_MS.boarding;
  const schedEnd = boardStart;

  return [
    { phase: 'Scheduled', startMs: boardStart - 6 * 3600_000, endMs: schedEnd },
    { phase: 'Boarding', startMs: boardStart, endMs: pushStart },
    { phase: 'Pushback', startMs: pushStart, endMs: taxiStart },
    { phase: 'TaxiOut', startMs: taxiStart, endMs: takeoffStart },
    { phase: 'TakeOff', startMs: takeoffStart, endMs: etd },
    { phase: 'Departed', startMs: etd, endMs: etd + 6 * 3600_000 },
  ];
}

export function phaseAt(windows: PhaseWindow[], simTimeMs: number): LifecyclePhase {
  for (const w of windows) {
    if (simTimeMs >= w.startMs && simTimeMs < w.endMs) return w.phase;
  }
  if (windows.length === 0) return 'Scheduled';
  if (simTimeMs < windows[0]!.startMs) return windows[0]!.phase;
  return windows[windows.length - 1]!.phase;
}

export function progressInPhase(windows: PhaseWindow[], phase: LifecyclePhase, simTimeMs: number): number {
  const w = windows.find((x) => x.phase === phase);
  if (!w) return 0;
  const dur = Math.max(1, w.endMs - w.startMs);
  return Math.min(1, Math.max(0, (simTimeMs - w.startMs) / dur));
}

/** Shift Landing/TakeOff windows forward when a runway slot is delayed. */
export function applyRunwayDelay(windows: PhaseWindow[], phase: 'Landing' | 'TakeOff', delayMs: number): PhaseWindow[] {
  if (delayMs <= 0) return windows;
  return windows.map((w) => {
    if (w.phase === phase) {
      return { ...w, startMs: w.startMs + delayMs, endMs: w.endMs + delayMs };
    }
    // Segments after the runway event shift by the same delay
    const order =
      phase === 'Landing'
        ? (['Landing', 'TaxiIn', 'AtGate'] as LifecyclePhase[])
        : (['TakeOff', 'Departed'] as LifecyclePhase[]);
    // For departures, taxi/push before takeoff stay; only takeoff+departed shift.
    // For arrivals, taxiIn/atGate after landing shift.
    if (phase === 'Landing' && (w.phase === 'TaxiIn' || w.phase === 'AtGate')) {
      return { ...w, startMs: w.startMs + delayMs, endMs: w.endMs + delayMs };
    }
    if (phase === 'TakeOff' && w.phase === 'Departed') {
      return { ...w, startMs: w.startMs + delayMs, endMs: w.endMs + delayMs };
    }
    void order;
    return w;
  });
}
