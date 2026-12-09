import { StatusBadge } from '@/components/StatusBadge';
import { formatSimTime, statusTone } from '@/core/flights/statusTone';
import type { Flight } from '@/core/schemas';

interface FidsBoardProps {
  title: string;
  flights: Flight[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  placeKey: 'origin' | 'destination';
  timeKey: 'sta' | 'std' | 'eta' | 'etd';
}

export function FidsBoard({
  title,
  flights,
  selectedId,
  onSelect,
  placeKey,
  timeKey,
}: FidsBoardProps) {
  return (
    <div className="flex min-h-0 flex-col">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{title}</h3>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-panel text-[10px] uppercase text-muted">
            <tr>
              <th className="py-1 pr-2">Flight</th>
              <th className="pr-2">{placeKey === 'origin' ? 'From' : 'To'}</th>
              <th className="pr-2">STA/STD</th>
              <th className="pr-2">ETA/ETD</th>
              <th className="pr-2">Gate</th>
              <th className="pr-2">Stand</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {flights.map((f) => (
              <tr
                key={f.id}
                className={`cursor-pointer border-t border-border/50 hover:bg-panel-2 ${
                  selectedId === f.id ? 'bg-accent/15' : ''
                }`}
                onClick={() => onSelect(f.id)}
              >
                <td className="py-1.5 pr-2 font-mono font-medium">{f.flightNo}</td>
                <td className="pr-2">{f[placeKey]}</td>
                <td className="pr-2 font-mono text-muted">
                  {formatSimTime(f.direction === 'arrival' ? f.sta : f.std)}
                </td>
                <td className="pr-2 font-mono">
                  {formatSimTime(f.direction === 'arrival' ? f.eta : f.etd)}
                </td>
                <td className="pr-2 font-mono text-muted">{shortId(f.gateId)}</td>
                <td className="pr-2 font-mono text-muted">{shortId(f.standId)}</td>
                <td>
                  <StatusBadge label={f.status} tone={statusTone(f.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* timeKey reserved for future column sort */}
      <span className="sr-only">{timeKey}</span>
    </div>
  );
}

function shortId(id: string | null): string {
  if (!id) return '—';
  const parts = id.split('_');
  return parts[parts.length - 1] ?? id;
}
