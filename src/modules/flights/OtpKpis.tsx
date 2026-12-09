import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import { KpiTile } from '@/components/KpiTile';
import type { OtpStats } from '@/core/flights/otp';

interface OtpKpisProps {
  stats: OtpStats;
}

export function OtpKpis({ stats }: OtpKpisProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile label="On-time %" value={`${stats.onTimePct}%`} hint="≤ 15 min delay" />
        <KpiTile label="Avg delay" value={`${stats.avgDelayMin} min`} />
        <KpiTile label="Delayed" value={String(stats.delayed)} hint={`of ${stats.totalEligible}`} />
        <KpiTile
          label="CXL / DIV"
          value={`${stats.cancelled}/${stats.diverted}`}
        />
      </div>
      <div className="h-48 rounded border border-border bg-panel-2 p-2">
        <p className="mb-1 text-xs text-muted">Delay causes</p>
        {stats.delayCauses.length === 0 ? (
          <p className="p-4 text-sm text-muted">No delays above threshold.</p>
        ) : (
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={stats.delayCauses}>
              <XAxis dataKey="cause" tick={{ fill: '#8b9bb4', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#8b9bb4', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: '#121826',
                  border: '1px solid #2a3548',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {stats.delayCauses.map((d) => (
                  <Cell key={d.cause} fill="#f0b429" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
