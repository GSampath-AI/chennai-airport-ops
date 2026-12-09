import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import type { BagStatus } from '@/core/schemas';
import { useBaggageStore } from '@/core/store';

const FLOW: Array<{ from: BagStatus; to: BagStatus }> = [
  { from: 'CheckedIn', to: 'Screening' },
  { from: 'Screening', to: 'Sorting' },
  { from: 'Sorting', to: 'Loaded' },
  { from: 'Loaded', to: 'InFlight' },
  { from: 'InFlight', to: 'Unloaded' },
  { from: 'Unloaded', to: 'OnBelt' },
  { from: 'OnBelt', to: 'Collected' },
];

export function BhsDiagram() {
  const bhs = useBaggageStore((s) => s.bhs);
  const byStatus = new Map(bhs.map((s) => [s.status, s]));
  const maxCount = Math.max(1, ...bhs.map((s) => s.count));

  if (bhs.length === 0) {
    return (
      <Panel title="BHS flow">
        <EmptyState message="Waiting for baggage simulation…" />
      </Panel>
    );
  }

  return (
    <Panel title="BHS flow (throughput / min)">
      <div className="space-y-3">
        <ul className="space-y-2">
          {bhs
            .filter((s) => s.count > 0 || ['Mishandled', 'Rush', 'Hold'].includes(s.status))
            .map((s) => (
              <li key={s.status} className="text-sm">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-medium">{s.status}</span>
                  <span className="font-mono text-xs text-muted">
                    {s.count} bags · {s.throughputPerMin}/min
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded bg-panel">
                  <div
                    className={`h-full rounded ${
                      s.status === 'Mishandled'
                        ? 'bg-status-crit'
                        : s.status === 'Hold' || s.status === 'Rush'
                          ? 'bg-status-warn'
                          : 'bg-accent'
                    }`}
                    style={{ width: `${Math.max(4, (s.count / maxCount) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
        </ul>

        <div className="rounded border border-border bg-panel px-3 py-2">
          <p className="mb-2 text-xs text-muted">Main path</p>
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {FLOW.map((edge, i) => {
              const from = byStatus.get(edge.from);
              const to = byStatus.get(edge.to);
              return (
                <span key={`${edge.from}-${edge.to}`} className="inline-flex items-center gap-1">
                  {i === 0 ? (
                    <span className="rounded border border-border px-1.5 py-0.5 font-mono">
                      {edge.from}
                      <span className="ml-1 text-muted">{from?.count ?? 0}</span>
                    </span>
                  ) : null}
                  <span className="text-muted" aria-hidden>
                    →
                  </span>
                  <span className="rounded border border-border px-1.5 py-0.5 font-mono">
                    {edge.to}
                    <span className="ml-1 text-muted">{to?.count ?? 0}</span>
                  </span>
                </span>
              );
            })}
          </div>
          {(byStatus.get('Mishandled')?.count ?? 0) > 0 ? (
            <p className="mt-2 text-xs text-status-crit">
              Mishandled branch: {byStatus.get('Mishandled')!.count} bags
            </p>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}
