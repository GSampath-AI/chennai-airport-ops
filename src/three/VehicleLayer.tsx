import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, BoxGeometry } from 'three';
import { useResourcesStore } from '@/core/store';
import { useFpsStore } from './fpsStore';

const COLOR: Record<string, string> = {
  Idle: '#8b95a8',
  EnRoute: '#3d8bfd',
  Busy: '#3ddc97',
  Maintenance: '#e0a14a',
};

export function VehicleLayer() {
  const vehicles = useResourcesStore((s) => s.vehicles);
  const graphics = useFpsStore((s) => s.effectiveGraphics);
  const meshRef = useRef<InstancedMesh>(null);
  const geom = useMemo(() => new BoxGeometry(7, 2.4, 3.2), []);
  const mat = useMemo(() => new MeshBasicMaterial({ color: '#ffffff' }), []);

  const list = useMemo(() => {
    if (graphics === 'Low') return vehicles.slice(0, 24);
    if (graphics === 'Medium') return vehicles.slice(0, 48);
    return vehicles;
  }, [vehicles, graphics]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const m = new Matrix4();
    const c = new Color();
    list.forEach((v, i) => {
      m.makeTranslation(v.position[0], 1.4, v.position[2]);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(COLOR[v.status] ?? '#8b95a8'));
    });
    mesh.count = list.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [list]);

  if (list.length === 0) return null;

  return <instancedMesh ref={meshRef} args={[geom, mat, Math.max(list.length, 1)]} />;
}
