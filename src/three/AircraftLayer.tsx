import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { useAircraftMotionStore, useFlightsStore } from '@/core/store';
import { useFpsStore } from './fpsStore';
import type { GraphicsMode } from '@/core/store/uiStore';

const MAX_AIRCRAFT = 256;
const tmpObj = new Object3D();
const tmpColor = new Color();

function maxLabels(graphics: GraphicsMode): number {
  if (graphics === 'Low') return 0;
  if (graphics === 'Medium') return 6;
  return 12;
}

function phaseColor(phase: string): string {
  switch (phase) {
    case 'Landing':
    case 'TakeOff':
      return '#3d8bfd';
    case 'TaxiIn':
    case 'TaxiOut':
    case 'Pushback':
      return '#3ecf8e';
    case 'AtGate':
    case 'Boarding':
      return '#8b9bb4';
    case 'Inbound':
    case 'Departed':
      return '#a78bfa';
    default:
      return '#6b7a90';
  }
}

export function AircraftLayer() {
  const motions = useAircraftMotionStore((s) => s.motions);
  const graphics = useFpsStore((s) => s.effectiveGraphics);
  const selectedFlightId = useFlightsStore((s) => s.selectedFlightId);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);
  const meshRef = useRef<InstancedMesh>(null);
  const lastCount = useRef(-1);

  const visible = useMemo(() => motions.filter((m) => m.visible).slice(0, MAX_AIRCRAFT), [motions]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < visible.length; i++) {
      const m = visible[i]!;
      tmpObj.position.set(m.position[0], m.position[1] + 4, m.position[2]);
      tmpObj.scale.set(18, 5, 18);
      tmpObj.rotation.set(0, (m.heading * Math.PI) / 180, 0);
      tmpObj.updateMatrix();
      mesh.setMatrixAt(i, tmpObj.matrix);
      tmpColor.set(m.flightId === selectedFlightId ? '#f0b429' : phaseColor(m.phase));
      mesh.setColorAt(i, tmpColor);
    }
    if (lastCount.current !== visible.length) {
      mesh.count = visible.length;
      lastCount.current = visible.length;
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  const labelLimit = maxLabels(graphics);
  const labels = (() => {
    if (labelLimit === 0) {
      const selected = visible.find((m) => m.flightId === selectedFlightId);
      return selected ? [selected] : [];
    }
    const base = visible.slice(0, labelLimit);
    const selected = visible.find((m) => m.flightId === selectedFlightId);
    if (selected && !base.some((m) => m.flightId === selected.flightId)) {
      return [...base.slice(0, Math.max(0, labelLimit - 1)), selected];
    }
    return base;
  })();

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, MAX_AIRCRAFT]}
        frustumCulled={false}
        onClick={(e) => {
          e.stopPropagation();
          const id = e.instanceId;
          if (id == null) return;
          const m = visible[id];
          if (m) setSelectedFlightId(m.flightId);
        }}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {labels.map((m) => {
        const selected = m.flightId === selectedFlightId;
        return (
          <Html
            key={m.flightId}
            position={[m.position[0], m.position[1] + 22, m.position[2]]}
            center
            distanceFactor={480}
            style={{ pointerEvents: 'none' }}
          >
            <div
              className={`whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] ${
                selected
                  ? 'border border-[#f0b429] bg-[#f0b429]/20 text-[#e8eef8]'
                  : 'border border-border bg-[#121826]/85 text-[#e8eef8]'
              }`}
            >
              {m.flightNo}
              <span className="text-[#8b9bb4]"> · {m.phase}</span>
            </div>
          </Html>
        );
      })}
    </group>
  );
}
