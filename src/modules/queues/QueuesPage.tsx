import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { KpiTile } from '@/components/KpiTile';
import { avgSecurityWait } from '@/core/overview/metrics';
import { useTerminalStore } from '@/core/store';

export function QueuesPage() {
  const queueLive = useTerminalStore((s) => s.queueLive);
  const suggestions = queueLive.filter((q) => q.suggestOpenLane);
  const avgWait =
    queueLive.length === 0
      ? 0
      : Math.round((queueLive.reduce((s, q) => s + q.waitMin, 0) / queueLive.length) * 10) / 10;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile label="Avg wait" value={`${avgWait} min`} />
        <KpiTile label="Security wait" value={`${avgSecurityWait(queueLive)} min`} />
        <KpiTile label="Queue points" value={String(queueLive.length)} />
        <KpiTile
          label="Open-lane suggestions"
          value={String(suggestions.length)}
          hint={suggestions[0]?.label}
        />
      </div>

      <Panel title="Live queues & wait times">
        {queueLive.length === 0 ? (
          <EmptyState message="Waiting for queue simulation…" />
        ) : (
          <ul className="space-y-2">
            {queueLive.map((q) => {
              const over = q.waitMin > q.targetWaitMin;
              return (
                <li
                  key={q.id}
                  className="rounded border border-border bg-panel-2 px-3 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">{q.label}</p>
                      <p className="font-mono text-xs text-muted">
                        {q.kind}
                        {q.terminal ? ` · ${q.terminal}` : ''}
                      </p>
                    </div>
                    <StatusBadge
                      label={`${q.waitMin} min wait`}
                      tone={over ? 'warn' : 'ok'}
                      icon={over ? '▲' : '●'}
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted md:grid-cols-4">
                    <span>
                      Queue <span className="font-mono text-ink">{q.queueLength}</span>
                    </span>
                    <span>
                      Arrival{' '}
                      <span className="font-mono text-ink">{q.arrivalRatePerMin}/min</span>
                    </span>
                    <span>
                      Open <span className="font-mono text-ink">{q.openLanes}</span> lanes
                    </span>
                    <span>
                      Recommended{' '}
                      <span className="font-mono text-ink">{q.recommendedLanes}</span>
                    </span>
                  </div>
                  {q.suggestOpenLane ? (
                    <p className="mt-2 rounded border border-status-warn/40 bg-status-warn/10 px-2 py-1 text-xs text-status-warn">
                      Suggestion: open another lane (target ≤ {q.targetWaitMin} min; now{' '}
                      {q.waitMin} min).
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
