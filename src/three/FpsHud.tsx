import { useFpsStore } from './fpsStore';
import { useUiStore } from '@/core/store';

export function FpsHud() {
  const fps = useFpsStore((s) => s.fps);
  const effective = useFpsStore((s) => s.effectiveGraphics);
  const user = useUiStore((s) => s.graphics);
  const autoNote = effective !== user ? ` · auto ${effective}` : '';

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-border bg-panel/80 px-2 py-1 font-mono text-[10px] text-muted">
      {fps} fps{autoNote}
    </div>
  );
}
