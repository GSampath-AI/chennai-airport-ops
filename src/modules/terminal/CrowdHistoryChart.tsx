import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CrowdHistoryPoint } from '@/core/sim/crowdModel';

interface CrowdHistoryChartProps {
  history: CrowdHistoryPoint[];
}

export function CrowdHistoryChart({ history }: CrowdHistoryChartProps) {
  const data = history.map((h) => ({
    time: new Date(h.timeMs).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }),
    T1: h.totalsByTerminal.T1 ?? 0,
    T2: h.totalsByTerminal.T2 ?? 0,
    T4: h.totalsByTerminal.T4 ?? 0,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid stroke="#2a3548" strokeDasharray="3 3" />
          <XAxis dataKey="time" tick={{ fill: '#8b9bb4', fontSize: 10 }} />
          <YAxis tick={{ fill: '#8b9bb4', fontSize: 10 }} />
          <Tooltip
            contentStyle={{ background: '#121826', border: '1px solid #2a3548', fontSize: 12 }}
          />
          <Legend />
          <Line type="monotone" dataKey="T1" stroke="#3d8bfd" dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="T2" stroke="#3ecf8e" dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="T4" stroke="#f0b429" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
