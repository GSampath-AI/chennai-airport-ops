/** Format sim epoch ms as HH:MM IST-style clock (local timezone of Date). */
export function formatClock(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const d = new Date(ms);
  return d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
}

export function formatIsoClock(iso: string): string {
  const ms = Date.parse(iso);
  return formatClock(Number.isFinite(ms) ? ms : null);
}
