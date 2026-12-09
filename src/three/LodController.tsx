import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import type { Object3D } from 'three';
import { Vector3 } from 'three';
import type { TerminalCode } from '@/core/data/modelIds';
import type { GraphicsMode } from '@/core/store/uiStore';
import { TERMINAL_CENTROIDS } from './terminalFocus';
import { terminalKeyFromObject } from './prepareScene';

/** Floor-slab centres from the GLB, so far shells switch around the real buildings. */
const CENTROID_VEC: Record<string, Vector3> = {
  T1: new Vector3(...TERMINAL_CENTROIDS.T1),
  T2: new Vector3(...TERMINAL_CENTROIDS.T2),
  T4: new Vector3(...TERMINAL_CENTROIDS.T4),
};

interface LodControllerProps {
  floors: Object3D[];
  lodFar: Object3D[];
  heavyDetail: Object3D[];
  mediumDetail: Object3D[];
  graphics: GraphicsMode;
  focusedTerminal: TerminalCode | null;
}

/**
 * Distance + graphics LOD:
 * - Far → shell only
 * - Near Low → shell structure (slab/facade/walls), no fittings
 * - Near Medium → + columns/doors/glazing
 * - Near High → + zones/POIs/assets when close, or always on the focused terminal
 */
export function LodController({
  floors,
  lodFar,
  heavyDetail,
  mediumDetail,
  graphics,
  focusedTerminal,
}: LodControllerProps) {
  const camera = useThree((s) => s.camera);
  const tmp = useRef(new Vector3());
  const last = useRef<{
    farKey: string;
    medKey: string;
    heavyKey: string;
  }>({ farKey: '', medKey: '', heavyKey: '' });

  useFrame(() => {
    const camPos = camera.getWorldPosition(tmp.current);
    const farDist = graphics === 'Low' ? 700 : graphics === 'Medium' ? 1400 : 2000;
    const nearHeavy =
      graphics === 'High' ? 380 : graphics === 'Medium' ? 220 : 0;
    const nearMedium = graphics === 'Low' ? 0 : graphics === 'Medium' ? 520 : 900;

    const farByTerminal: Record<string, boolean> = { T1: false, T2: false, T4: false };
    const heavyByTerminal: Record<string, boolean> = { T1: false, T2: false, T4: false };
    const mediumByTerminal: Record<string, boolean> = { T1: false, T2: false, T4: false };

    for (const key of Object.keys(CENTROID_VEC)) {
      const c = CENTROID_VEC[key]!;
      const d = camPos.distanceTo(c);
      const useFar = graphics === 'Low' ? d > 420 : d > farDist;
      farByTerminal[key] = useFar;
      mediumByTerminal[key] = !useFar && nearMedium > 0 && d < nearMedium;
      heavyByTerminal[key] =
        (!useFar && nearHeavy > 0 && d < nearHeavy) || focusedTerminal === key;
    }

    const farKey = `${farByTerminal.T1}${farByTerminal.T2}${farByTerminal.T4}`;
    const medKey = `${mediumByTerminal.T1}${mediumByTerminal.T2}${mediumByTerminal.T4}`;
    const heavyKey = `${heavyByTerminal.T1}${heavyByTerminal.T2}${heavyByTerminal.T4}${focusedTerminal ?? ''}`;
    if (
      farKey === last.current.farKey &&
      medKey === last.current.medKey &&
      heavyKey === last.current.heavyKey
    ) {
      return;
    }
    last.current = { farKey, medKey, heavyKey };

    for (const floor of floors) {
      const key = terminalKeyFromObject(floor);
      if (!key) continue;
      floor.visible = !farByTerminal[key];
    }
    for (const lod of lodFar) {
      const key = terminalKeyFromObject(lod);
      if (!key) {
        lod.visible = false;
        continue;
      }
      lod.visible = Boolean(farByTerminal[key]);
    }
    for (const obj of mediumDetail) {
      const key = terminalKeyFromObject(obj);
      obj.visible = key ? Boolean(mediumByTerminal[key]) : false;
    }
    for (const obj of heavyDetail) {
      const key = terminalKeyFromObject(obj);
      obj.visible = key ? Boolean(heavyByTerminal[key]) : false;
    }
  });

  return null;
}
