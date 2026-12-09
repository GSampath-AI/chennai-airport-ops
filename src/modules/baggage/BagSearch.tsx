import { useMemo } from 'react';
import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { findBags } from '@/core/sim/baggageModel';
import { useBaggageStore } from '@/core/store';
import { formatIsoClock } from './formatTime';

function toneFor(status: string): 'ok' | 'warn' | 'crit' | 'neutral' {
  if (status === 'Mishandled') return 'crit';
  if (status === 'Hold' || status === 'Rush') return 'warn';
  if (status === 'Collected' || status === 'OnBelt') return 'ok';
  return 'neutral';
}

export function BagSearch() {
  const bags = useBaggageStore((s) => s.bags);
  const query = useBaggageStore((s) => s.searchQuery);
  const setQuery = useBaggageStore((s) => s.setSearchQuery);
  const selectedBagId = useBaggageStore((s) => s.selectedBagId);
  const setSelectedBagId = useBaggageStore((s) => s.setSelectedBagId);

  const hits = useMemo(() => findBags(bags, query).slice(0, 40), [bags, query]);
  const selected = bags.find((b) => b.id === selectedBagId) ?? hits[0] ?? null;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <Panel title="Bag search">
        <label className="block text-xs text-muted" htmlFor="bag-search">
          Tag, flight no., or bag id
        </label>
        <input
          id="bag-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedBagId(null);
          }}
          placeholder="e.g. MAA00000001 or 6E"
          className="mt-1 w-full min-h-tap rounded border border-border bg-panel-2 px-3 font-mono text-sm text-ink outline-none focus:border-accent"
        />
        {query.trim() === '' ? (
          <p className="mt-3 text-xs text-muted">Enter a bag tag or flight to see history.</p>
        ) : hits.length === 0 ? (
          <EmptyState message="No bags match that query." />
        ) : (
          <ul className="mt-3 max-h-48 space-y-1 overflow-auto">
            {hits.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  className={`flex w-full min-h-tap items-center justify-between gap-2 rounded border px-2 py-2 text-left text-sm ${
                    selected?.id === b.id
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-panel-2 hover:bg-panel'
                  }`}
                  onClick={() => setSelectedBagId(b.id)}
                >
                  <span className="font-mono">{b.tag}</span>
                  <span className="font-mono text-xs text-muted">{b.flightNo}</span>
                  <StatusBadge label={b.status} tone={toneFor(b.status)} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Bag history">
        {!selected ? (
          <EmptyState message="Select a bag to view its full history." />
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-sm font-medium text-ink">{selected.tag}</p>
              <StatusBadge label={selected.status} tone={toneFor(selected.status)} />
              {selected.special ? (
                <StatusBadge
                  label={selected.special}
                  tone={selected.special === 'Mishandled' ? 'crit' : 'warn'}
                  icon="!"
                />
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted">
              {selected.flightNo} · {selected.direction} · {selected.flightId}
              {selected.beltId ? ` · ${selected.beltId}` : ''}
            </p>
            <ol className="mt-3 space-y-2 border-l border-border pl-3">
              {selected.history.map((h, i) => (
                <li key={`${h.status}-${h.at}-${i}`} className="relative text-sm">
                  <span
                    className="absolute -left-[17px] top-1.5 h-2 w-2 rounded-full bg-accent"
                    aria-hidden
                  />
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-xs text-muted">{formatIsoClock(h.at)}</span>
                    <span className="font-medium">{h.status}</span>
                  </div>
                  {h.note ? <p className="text-xs text-muted">{h.note}</p> : null}
                </li>
              ))}
            </ol>
          </div>
        )}
      </Panel>
    </div>
  );
}
