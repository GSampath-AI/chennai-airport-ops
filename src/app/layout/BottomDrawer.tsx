import clsx from 'clsx';
import { useFlightsStore, useUiStore } from '@/core/store';

const PHASES = [
  'Inbound',
  'Landed',
  'TaxiIn',
  'AtGate',
  'Boarding',
  'Pushback',
  'TaxiOut',
  'TakeOff',
] as const;

export function BottomDrawer() {
  const open = useUiStore((s) => s.bottomDrawerOpen);
  const setOpen = useUiStore((s) => s.setBottomDrawerOpen);
  const flights = useFlightsStore((s) => s.flights);
  const selectedFlightId = useFlightsStore((s) => s.selectedFlightId);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);

  const select = (id: string) => {
    setSelectedFlightId(id);
    setSelectedObjectMeta(null);
    const f = flights.find((x) => x.id === id);
    if (f?.standId) setSelectedObjectName(f.standId);
  };

  return (
    <div className="border-t border-border bg-panel">
      <button
        type="button"
        className="flex min-h-tap w-full items-center justify-between px-3 text-xs text-muted hover:bg-panel-2"
        onClick={() => setOpen(!open)}
      >
        <span>Flight strips</span>
        <span>{open ? 'Collapse' : 'Expand'}</span>
      </button>
      {open ? (
        <div className="flex gap-2 overflow-x-auto px-3 pb-3">
          {PHASES.map((phase) => {
            const rows = flights.filter((f) => f.status === phase).slice(0, 10);
            return (
              <div key={phase} className="min-w-[150px] rounded border border-border bg-panel-2 p-2">
                <p className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                  <span>{phase}</span>
                  <span className="font-mono">{rows.length}</span>
                </p>
                {rows.length === 0 ? (
                  <p className="text-xs text-muted/70">—</p>
                ) : (
                  rows.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={clsx(
                        'mb-1 block w-full rounded px-2 py-1 text-left font-mono text-xs',
                        selectedFlightId === f.id
                          ? 'bg-accent/30 ring-1 ring-accent'
                          : 'bg-surface hover:ring-1 hover:ring-accent',
                      )}
                      onClick={() => select(f.id)}
                    >
                      <span className="block">{f.flightNo}</span>
                      <span className="block text-[10px] text-muted">
                        {f.standId?.split('_').slice(-1)[0] ?? '—'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
