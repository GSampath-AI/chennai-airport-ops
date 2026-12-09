import type { FlightStatus } from '@/core/schemas';

export function statusTone(
  status: FlightStatus,
): 'ok' | 'warn' | 'crit' | 'neutral' {
  switch (status) {
    case 'Delayed':
    case 'Boarding':
      return 'warn';
    case 'Cancelled':
    case 'Diverted':
      return 'crit';
    case 'Landed':
    case 'Departed':
    case 'AtGate':
      return 'ok';
    default:
      return 'neutral';
  }
}

export function formatSimTime(iso: string | undefined, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  });
}
