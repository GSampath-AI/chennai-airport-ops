import { useProgress } from '@react-three/drei';

/** Overlay outside the canvas; reads drei's global loading store. */
export function LoadingProgressOverlay() {
  const { active, progress, loaded, total, item } = useProgress();

  if (!active && progress === 0) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0a0e17]/60">
        <p className="text-sm text-muted">Starting 3D…</p>
      </div>
    );
  }

  if (!active && progress >= 100) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0a0e17]/75">
      <div className="w-72 rounded-lg border border-border bg-panel p-4 shadow-xl">
        <p className="text-sm font-medium text-ink">Loading airport model</p>
        <div className="mt-3 h-2 overflow-hidden rounded bg-panel-2">
          <div
            className="h-full bg-accent transition-[width] duration-200"
            style={{ width: `${Math.min(100, Math.max(progress, 2))}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-muted">
          {Math.round(progress)}%
          {total ? ` · ${loaded}/${total}` : ''}
        </p>
        {item ? (
          <p className="mt-1 truncate font-mono text-[10px] text-muted/80" title={item}>
            {item}
          </p>
        ) : null}
      </div>
    </div>
  );
}
