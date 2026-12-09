import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { useBaggageStore, useUiStore } from '@/core/store';
import { formatClock } from './formatTime';

export function BeltPanel() {
  const belts = useBaggageStore((s) => s.belts);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setActiveModule = useUiStore((s) => s.setActiveModule);

  return (
    <Panel title="Arrival belts">
      {belts.length === 0 ? (
        <EmptyState message="No belts loaded." />
      ) : (
        <ul className="space-y-2">
          {belts.map((b) => {
            const active = Boolean(b.currentFlightId);
            return (
              <li
                key={b.id}
                className="rounded border border-border bg-panel-2 px-3 py-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-ink">{b.label}</p>
                    <p className="font-mono text-xs text-muted">
                      {b.id}
                      {b.terminal ? ` · ${b.terminal}` : ''}
                    </p>
                  </div>
                  <StatusBadge
                    label={active ? 'Active' : 'Idle'}
                    tone={active ? 'ok' : 'neutral'}
                    icon={active ? '●' : '○'}
                  />
                </div>
                {active ? (
                  <dl className="mt-2 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
                    <div>
                      <dt className="text-muted">Flight</dt>
                      <dd className="font-mono text-ink">{b.currentFlightNo ?? b.currentFlightId}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">First bag</dt>
                      <dd className="font-mono text-ink">{formatClock(b.firstBagMs)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Last bag</dt>
                      <dd className="font-mono text-ink">{formatClock(b.lastBagMs)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Remaining</dt>
                      <dd className="font-mono text-ink">
                        {b.bagsRemaining}/{b.bagsTotal}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">On belt</dt>
                      <dd className="font-mono text-ink">{b.bagsOnBelt}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Collected</dt>
                      <dd className="font-mono text-ink">{b.bagsCollected}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-xs text-muted">No arriving flight assigned right now.</p>
                )}
                {b.poiRef ? (
                  <button
                    type="button"
                    className="mt-2 min-h-tap rounded border border-border px-2 text-xs hover:bg-panel"
                    onClick={() => {
                      setSelectedObjectName(b.poiRef);
                      setActiveModule('scene3d');
                    }}
                  >
                    Show in 3D
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
