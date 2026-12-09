import type { Flight } from '@/core/schemas';
import type { AircraftMotion } from '@/core/sim/types';

/** Find flight currently associated with a stand / gate model name. */
export function flightForStand(
  flights: Flight[],
  motions: AircraftMotion[],
  standName: string,
): Flight | null {
  const motion = motions.find((m) => m.standId === standName && m.visible);
  if (motion) {
    return flights.find((f) => f.id === motion.flightId) ?? null;
  }
  return (
    flights.find(
      (f) =>
        f.standId === standName &&
        (f.status === 'AtGate' || f.status === 'Boarding' || f.status === 'Pushback'),
    ) ??
    flights.find((f) => f.standId === standName) ??
    null
  );
}

export function flightById(flights: Flight[], id: string | null): Flight | null {
  if (!id) return null;
  return flights.find((f) => f.id === id) ?? null;
}
