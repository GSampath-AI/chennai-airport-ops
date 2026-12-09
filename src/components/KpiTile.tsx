import { Sparkline } from './Sparkline';

interface KpiTileProps {
  label: string;
  value: string;
  hint?: string;
  series?: number[];
}

export function KpiTile({ label, value, hint, series }: KpiTileProps) {
  return (
    <div className="rounded-lg border border-border bg-panel-2 px-3 py-3">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-ink">{value}</p>
      {series ? <Sparkline values={series} /> : null}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
