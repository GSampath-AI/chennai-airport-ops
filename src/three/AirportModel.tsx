import { useGLTF } from '@react-three/drei';
import { useLayoutEffect, useMemo } from 'react';
import { useUiStore } from '@/core/store';
import { useFpsStore } from './fpsStore';
import { prepareScene } from './prepareScene';
import { LodController } from './LodController';
import { SelectionController } from './SelectionController';
import { CrowdHeatmap } from './CrowdHeatmap';
import type { PickedObjectInfo } from './types';
import type { GraphicsMode } from '@/core/store/uiStore';

const MODEL_URL = '/models/Chennai_Airport.glb';

interface AirportModelProps {
  graphics: GraphicsMode;
  selectedName: string | null;
  onPick: (info: PickedObjectInfo | null) => void;
  onReady?: () => void;
  showCrowdHeatmap?: boolean;
}

export function AirportModel({
  graphics,
  selectedName,
  onPick,
  onReady,
  showCrowdHeatmap = true,
}: AirportModelProps) {
  const gltf = useGLTF(MODEL_URL, true);
  const root = gltf.scene;
  const focusedTerminal = useUiStore((s) => s.focusedTerminal);
  const effectiveGraphics = useFpsStore((s) => s.effectiveGraphics);
  const detailGraphics =
    graphics === 'Low' || effectiveGraphics === 'Low'
      ? 'Low'
      : graphics === 'Medium' || effectiveGraphics === 'Medium'
        ? 'Medium'
        : 'High';

  const meta = useMemo(() => prepareScene(root), [root]);

  useLayoutEffect(() => {
    onReady?.();
  }, [meta, onReady]);

  return (
    <>
      <primitive object={root} />
      <LodController
        floors={meta.floors}
        lodFar={meta.lodFar}
        heavyDetail={meta.heavyDetail}
        mediumDetail={meta.mediumDetail}
        graphics={detailGraphics}
        focusedTerminal={focusedTerminal}
      />
      <SelectionController
        root={root}
        onPick={onPick}
        selectedName={selectedName}
        focusedTerminal={focusedTerminal}
        graphics={detailGraphics}
      />
      {showCrowdHeatmap ? <CrowdHeatmap root={root} graphics={detailGraphics} /> : null}
    </>
  );
}

useGLTF.preload(MODEL_URL, true);
