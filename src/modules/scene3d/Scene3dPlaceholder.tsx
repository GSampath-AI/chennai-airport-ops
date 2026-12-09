import { Panel } from '@/components/Panel';

export function Scene3dPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center bg-[radial-gradient(ellipse_at_center,_#152033_0%,_#0a0e17_70%)] p-3">
      <Panel title="Live 3D airport" className="max-w-lg w-full">
        <p className="text-sm text-muted">
          Model ready at <code className="font-mono text-ink">/models/Chennai_Airport.glb</code>{' '}
          with Draco decoder under <code className="font-mono text-ink">/draco/</code>.
        </p>
        <p className="mt-2 text-sm text-muted">
          Stage 2 loads the GLB, camera presets, picking by <code>userData.type</code>, and LOD.
        </p>
      </Panel>
    </div>
  );
}
