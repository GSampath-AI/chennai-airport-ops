import clsx from 'clsx';
import type { ZoneOccupancy } from '@/core/sim/crowdModel';

interface FloorPlanHeatmapProps {
  occupancy: ZoneOccupancy[];
  selectedId: string | null;
  onSelect: (zoneId: string) => void;
}

const LEVEL_COLOR = {
  green: 'bg-status-ok/70 border-status-ok',
  amber: 'bg-status-warn/70 border-status-warn',
  red: 'bg-status-crit/70 border-status-crit',
} as const;

export function FloorPlanHeatmap({ occupancy, selectedId, onSelect }: FloorPlanHeatmapProps) {
  const byTerminal = ['T1', 'T2', 'T4'] as const;

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {byTerminal.map((term) => {
        const zones = occupancy.filter((z) => z.terminal === term);
        return (
          <div key={term} className="rounded border border-border bg-panel-2 p-2">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{term}</p>
            <div className="grid grid-cols-1 gap-2">
              {zones.map((z) => (
                <button
                  key={z.zoneId}
                  type="button"
                  onClick={() => onSelect(z.zoneId)}
                  className={clsx(
                    'min-h-tap rounded border px-2 py-2 text-left text-xs transition',
                    LEVEL_COLOR[z.level],
                    selectedId === z.zoneId && 'ring-2 ring-accent',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">{z.label}</span>
                    <span className="font-mono text-ink">{Math.round(z.occupancyPct)}%</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-ink/80">
                    {z.headcount}/{z.capacity} · +15m {z.forecast15} · +60m {z.forecast60}
                  </p>
                </button>
              ))}
              {zones.length === 0 ? <p className="text-xs text-muted">No zones</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
