import { Panel } from '@/components/Panel';
import { useUiStore } from '@/core/store';

/** Lightweight overview tile — avoids mounting a second WebGL context. */
export function Scene3dTeaser() {
  const setActive = useUiStore((s) => s.setActiveModule);

  return (
    <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_center,_#152033_0%,_#0a0e17_70%)] p-3">
      <Panel title="Live 3D airport" className="w-full max-w-md">
        <p className="text-sm text-muted">
          Orbit the Chennai airfield, click stands/gates/zones, and fly between camera presets.
        </p>
        <button
          type="button"
          className="mt-4 min-h-tap w-full rounded border border-accent bg-accent/20 px-3 text-sm font-medium text-ink hover:bg-accent/30"
          onClick={() => setActive('scene3d')}
        >
          Open 3D view
        </button>
      </Panel>
    </div>
  );
}
