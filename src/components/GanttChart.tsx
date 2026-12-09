import clsx from 'clsx';
import type { GanttBlock } from '@/core/flights/gantt';

interface GanttChartProps {
  title: string;
  blocks: GanttBlock[];
  lanes: string[];
  windowStart: number;
  windowEnd: number;
  simTimeMs: number;
  selectedFlightId: string | null;
  onSelect: (flightId: string) => void;
}

export function GanttChart({
  blocks,
  lanes,
  windowStart,
  windowEnd,
  simTimeMs,
  selectedFlightId,
  onSelect,
}: GanttChartProps) {
  const span = Math.max(1, windowEnd - windowStart);
  const nowPct = ((simTimeMs - windowStart) / span) * 100;

  return (
    <div className="overflow-auto">
      <div className="min-w-[640px]">
        {lanes.map((lane) => {
          const row = blocks.filter((b) => b.lane === lane);
          return (
            <div key={lane} className="mb-2 grid grid-cols-[140px_1fr] items-stretch gap-2">
              <div className="truncate font-mono text-[11px] text-muted" title={lane}>
                {lane}
              </div>
              <div className="relative h-8 rounded border border-border bg-panel-2">
                <div
                  className="pointer-events-none absolute bottom-0 top-0 w-px bg-accent/80"
                  style={{ left: `${Math.min(100, Math.max(0, nowPct))}%` }}
                />
                {row.map((b) => {
                  const left = ((b.startMs - windowStart) / span) * 100;
                  const width = ((b.endMs - b.startMs) / span) * 100;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      title={`${b.flightNo} · ${b.status}${b.conflict ? ' · CONFLICT' : ''}`}
                      className={clsx(
                        'absolute top-1 bottom-1 overflow-hidden rounded px-1 text-left font-mono text-[10px] text-ink',
                        b.conflict
                          ? 'bg-status-crit/70 ring-1 ring-status-crit'
                          : 'bg-accent/50 hover:bg-accent/70',
                        selectedFlightId === b.flightId && 'ring-2 ring-status-warn',
                      )}
                      style={{
                        left: `${left}%`,
                        width: `${Math.max(width, 0.8)}%`,
                      }}
                      onClick={() => onSelect(b.flightId)}
                    >
                      {b.flightNo}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
