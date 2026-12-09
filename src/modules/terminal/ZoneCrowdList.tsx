import type { ZoneOccupancy } from '@/core/sim/crowdModel';
import { useTerminalStore } from '@/core/store';
import type { TerminalCode } from '@/core/data/modelIds';
import { levelColor } from '@/three/zoneHeatmapAnchors';

interface ZoneCrowdListProps {
  terminal: TerminalCode;
  activeZoneId: string | null;
  onSelect: (zoneId: string) => void;
}

function shortLabel(label: string): string {
  return label.replace(/^T\d\s+/, '');
}

export function ZoneCrowdList({ terminal, activeZoneId, onSelect }: ZoneCrowdListProps) {
  const occupancy = useTerminalStore((s) => s.occupancy);
  const rows = occupancy.filter((z) => z.terminal === terminal);
  const pax = rows.reduce((sum, z) => sum + z.headcount, 0);

  if (rows.length === 0) {
    return <p className="text-xs text-muted">Waiting for crowd simulation…</p>;
  }

  return (
    <div className="space-y-1">
      {rows.map((z) => (
        <ZoneRow
          key={z.zoneId}
          zone={z}
          active={z.zoneId === activeZoneId}
          onSelect={() => onSelect(z.zoneId)}
        />
      ))}
      <p className="pt-1 font-mono text-[10px] text-muted">{pax} passengers in this terminal</p>
    </div>
  );
}

function ZoneRow({
  zone,
  active,
  onSelect,
}: {
  zone: ZoneOccupancy;
  active: boolean;
  onSelect: () => void;
}) {
  const color = levelColor(zone.level);
  const pct = Math.max(0, Math.min(100, Math.round(zone.occupancyPct)));
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded px-1.5 py-1 text-left ${active ? 'bg-white/10' : 'hover:bg-white/5'}`}
    >
      <span className="flex items-center gap-2">
        <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-xs text-ink">{shortLabel(zone.label)}</span>
        <span className="font-mono text-xs text-ink">{pct}%</span>
      </span>
      <span className="mt-1 block h-1 overflow-hidden rounded bg-white/10">
        <span className="block h-full" style={{ width: `${pct}%`, background: color }} />
      </span>
      <span className="mt-0.5 block font-mono text-[10px] text-muted">
        {zone.headcount}/{zone.capacity} · +15 {zone.forecast15} · +60 {zone.forecast60}
      </span>
    </button>
  );
}
