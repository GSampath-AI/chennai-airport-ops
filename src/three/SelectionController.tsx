import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type { Mesh, Object3D } from 'three';
import { Vector2, Vector3 } from 'three';
import type { TerminalCode } from '@/core/data/modelIds';
import type { GraphicsMode } from '@/core/store/uiStore';
import { findPickable } from './findPickable';
import { setEmissiveHighlight } from './prepareScene';
import {
  isTerminalCrowdPick,
  resolveSceneHit,
  terminalCodeFromObject,
  terminalTitle,
} from './terminalFocus';
import type { PickedObjectInfo } from './types';

interface SelectionControllerProps {
  root: Object3D;
  onPick: (info: PickedObjectInfo | null) => void;
  selectedName: string | null;
  focusedTerminal: TerminalCode | null;
  graphics: GraphicsMode;
}

function collectMeshes(obj: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  obj.traverse((c) => {
    const m = c as Mesh;
    if (m.isMesh) meshes.push(m);
  });
  return meshes;
}

function findNamed(root: Object3D, name: string): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((o) => {
    if (!found && o.name === name) found = o;
  });
  return found;
}

function crowdPick(object: Object3D): PickedObjectInfo | null {
  const terminal = terminalCodeFromObject(object);
  const info = findPickable(object);
  if (terminal && info && isTerminalCrowdPick(info.name, info.type, terminal)) {
    return {
      name: terminalTitle(terminal),
      type: 'terminal',
      userData: { terminal },
    };
  }
  if (!info && terminal && isTerminalCrowdPick(object.name, null, terminal)) {
    return {
      name: terminalTitle(terminal),
      type: 'terminal',
      userData: { terminal },
    };
  }
  return info;
}

export function SelectionController({
  root,
  onPick,
  selectedName,
  focusedTerminal,
  graphics,
}: SelectionControllerProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const raycaster = useThree((s) => s.raycaster);
  const camera = useThree((s) => s.camera);
  const highlightedRef = useRef<Mesh[]>([]);
  const pointer = useRef(new Vector2());
  const lastHover = useRef(0);
  const lastCursor = useRef('');
  const [label, setLabel] = useState<{ text: string; position: [number, number, number] } | null>(
    null,
  );

  const clearHighlight = () => {
    for (const m of highlightedRef.current) setEmissiveHighlight(m, false);
    highlightedRef.current = [];
  };

  const highlight = (obj: Object3D | null, labelName: string | null) => {
    clearHighlight();
    if (obj) {
      const meshes = collectMeshes(obj);
      for (const m of meshes) setEmissiveHighlight(m, true);
      highlightedRef.current = meshes;
    }
    if (obj && labelName) {
      const v = new Vector3();
      obj.getWorldPosition(v);
      setLabel({ text: labelName, position: [v.x, v.y + 18, v.z] });
    } else {
      setLabel(null);
    }
  };

  useEffect(() => {
    if (!selectedName) {
      highlight(null, null);
      return;
    }
    highlight(findNamed(root, selectedName), selectedName);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- highlight is local
  }, [selectedName, root]);

  useEffect(() => {
    const el = gl.domElement;
    const hoverEnabled = graphics !== 'Low';
    const hoverHz = graphics === 'High' ? 20 : 10;
    const hoverMinMs = 1000 / hoverHz;

    const setPointerFromEvent = (ev: PointerEvent | MouseEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.current.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const setCursor = (value: string) => {
      if (lastCursor.current === value) return;
      lastCursor.current = value;
      el.style.cursor = value;
    };

    const pickHit = () => {
      raycaster.setFromCamera(pointer.current, camera);
      // Prefer the airport root — far fewer invisible site meshes than scene.children
      return resolveSceneHit(raycaster.intersectObject(root, true), root);
    };

    const onPointerMove = (ev: PointerEvent) => {
      setPointerFromEvent(ev);
      const now = performance.now();
      if (now - lastHover.current < hoverMinMs) return;
      lastHover.current = now;

      const hit = pickHit();
      if (hit.type === 'empty' || hit.type === 'blocked') {
        setCursor('default');
        return;
      }
      if (hit.type === 'beacon') {
        setCursor('pointer');
        return;
      }
      const terminal = terminalCodeFromObject(hit.object);
      if (focusedTerminal && terminal === focusedTerminal) {
        setCursor('pointer');
        return;
      }
      const info = findPickable(hit.object);
      setCursor(info ? 'pointer' : 'default');
      if (!hoverEnabled) return;
      if (info && info.name !== selectedName) {
        const obj = findNamed(root, info.name);
        if (obj) highlight(obj, selectedName ? selectedName : info.name);
      }
    };

    const onClick = (ev: MouseEvent) => {
      setPointerFromEvent(ev);
      const hit = pickHit();
      if (hit.type === 'empty') {
        onPick(null);
        return;
      }
      if (hit.type === 'blocked') return;
      if (hit.type === 'beacon') {
        onPick({
          name: terminalTitle(hit.code),
          type: 'terminal',
          userData: { terminal: hit.code },
        });
        return;
      }
      onPick(crowdPick(hit.object));
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('click', onClick);
    return () => {
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('click', onClick);
      el.style.cursor = 'default';
      clearHighlight();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, raycaster, camera, root, onPick, selectedName, focusedTerminal, graphics]);

  if (!label || graphics === 'Low') return null;

  return (
    <Html position={label.position} center distanceFactor={420} style={{ pointerEvents: 'none' }}>
      <div className="whitespace-nowrap rounded border border-accent/50 bg-[#121826]/90 px-2 py-1 font-mono text-xs text-[#e8eef8] shadow-lg">
        {label.text}
      </div>
    </Html>
  );
}
