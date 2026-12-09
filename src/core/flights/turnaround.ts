import type { Flight } from '@/core/schemas';

export type TurnaroundStepId =
  | 'deboarding'
  | 'cleaning'
  | 'catering'
  | 'fuelling'
  | 'baggage'
  | 'boarding';

export interface TurnaroundStep {
  id: TurnaroundStepId;
  label: string;
  progress: number; // 0..1
  late: boolean;
}

const STEPS: Array<{ id: TurnaroundStepId; label: string; share: number }> = [
  { id: 'deboarding', label: 'Deboarding', share: 0.18 },
  { id: 'cleaning', label: 'Cleaning', share: 0.14 },
  { id: 'catering', label: 'Catering', share: 0.14 },
  { id: 'fuelling', label: 'Fuelling', share: 0.16 },
  { id: 'baggage', label: 'Baggage', share: 0.18 },
  { id: 'boarding', label: 'Boarding', share: 0.2 },
];

/**
 * Deterministic turnaround progress from flight id + delay.
 * Late steps when delayMinutes > 15 and step is unfinished relative to schedule pressure.
 */
export function turnaroundForFlight(flight: Flight, simTimeMs: number): TurnaroundStep[] {
  const base = hash(flight.id) % 1000;
  const pressure = flight.delayMinutes > 15 ? 0.85 : 1;
  // Overall progress leans on status
  let overall = 0.15 + (base % 70) / 100;
  if (flight.status === 'Boarding') overall = 0.82;
  if (flight.status === 'AtGate') overall = 0.45 + ((simTimeMs / 60_000) % 40) / 100;
  if (flight.status === 'Pushback' || flight.status === 'TaxiOut') overall = 1;
  if (flight.direction === 'arrival' && (flight.status === 'TaxiIn' || flight.status === 'Landed')) {
    overall = 0.1;
  }
  overall = Math.min(1, Math.max(0, overall));

  let cursor = 0;
  return STEPS.map((step, i) => {
    const start = cursor;
    cursor += step.share;
    const local = (overall - start) / step.share;
    const progress = Math.min(1, Math.max(0, local));
    const late =
      flight.delayMinutes > 15 &&
      progress < 1 &&
      i >= 2 &&
      pressure < 1 &&
      (base + i * 17) % 3 === 0;
    return { id: step.id, label: step.label, progress, late };
  });
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
