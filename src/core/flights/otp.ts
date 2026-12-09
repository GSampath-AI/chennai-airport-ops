import type { Flight } from '@/core/schemas';

export interface OtpStats {
  totalEligible: number;
  onTime: number;
  delayed: number;
  cancelled: number;
  diverted: number;
  onTimePct: number;
  avgDelayMin: number;
  delayCauses: Array<{ cause: string; count: number }>;
}

const ON_TIME_THRESHOLD_MIN = 15;

export function computeOtp(flights: Flight[]): OtpStats {
  const eligible = flights.filter((f) => f.status !== 'Cancelled' && f.status !== 'Diverted');
  const cancelled = flights.filter((f) => f.status === 'Cancelled').length;
  const diverted = flights.filter((f) => f.status === 'Diverted').length;
  const delayed = eligible.filter((f) => f.delayMinutes > ON_TIME_THRESHOLD_MIN);
  const onTime = eligible.length - delayed.length;
  const delaySum = eligible.reduce((s, f) => s + Math.max(0, f.delayMinutes), 0);
  const causeMap = new Map<string, number>();
  for (const f of delayed) {
    const cause = f.delayCause ?? 'Unknown';
    causeMap.set(cause, (causeMap.get(cause) ?? 0) + 1);
  }
  const delayCauses = [...causeMap.entries()]
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalEligible: eligible.length,
    onTime,
    delayed: delayed.length,
    cancelled,
    diverted,
    onTimePct: eligible.length === 0 ? 100 : Math.round((onTime / eligible.length) * 1000) / 10,
    avgDelayMin:
      eligible.length === 0 ? 0 : Math.round((delaySum / eligible.length) * 10) / 10,
    delayCauses,
  };
}
