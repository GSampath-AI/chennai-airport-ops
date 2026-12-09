export function HeatmapLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-muted">
      <span className="inline-flex items-center gap-1">
        <i className="inline-block h-2.5 w-2.5 rounded-sm bg-status-ok" aria-hidden />
        &lt; 60%
      </span>
      <span className="inline-flex items-center gap-1">
        <i className="inline-block h-2.5 w-2.5 rounded-sm bg-status-warn" aria-hidden />
        60–85%
      </span>
      <span className="inline-flex items-center gap-1">
        <i className="inline-block h-2.5 w-2.5 rounded-sm bg-status-crit" aria-hidden />
        &gt; 85%
      </span>
    </div>
  );
}
