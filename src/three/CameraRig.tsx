import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAMERA_PRESETS, DEFAULT_CAMERA } from './cameraPresets';
import type { CameraPresetId } from './types';

interface CameraRigProps {
  presetId: CameraPresetId | null;
  onPresetApplied: () => void;
  flyToTarget: Vector3 | null;
  onFlyToDone: () => void;
}

interface CamAnim {
  fromPos: Vector3;
  toPos: Vector3;
  fromTarget: Vector3;
  toTarget: Vector3;
  t: number;
  active: boolean;
  kind: 'preset' | 'fly';
}

export function CameraRig({
  presetId,
  onPresetApplied,
  flyToTarget,
  onFlyToDone,
}: CameraRigProps) {
  const controls = useRef<OrbitControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  const anim = useRef<CamAnim | null>(null);

  useEffect(() => {
    if (!presetId || !controls.current) return;
    const preset = CAMERA_PRESETS[presetId];
    anim.current = {
      fromPos: camera.position.clone(),
      toPos: new Vector3(...preset.position),
      fromTarget: controls.current.target.clone(),
      toTarget: new Vector3(...preset.target),
      t: 0,
      active: true,
      kind: 'preset',
    };
  }, [presetId, camera]);

  useEffect(() => {
    if (!flyToTarget || !controls.current) return;
    const toTarget = flyToTarget.clone();
    anim.current = {
      fromPos: camera.position.clone(),
      toPos: toTarget.clone().add(new Vector3(120, 90, 120)),
      fromTarget: controls.current.target.clone(),
      toTarget,
      t: 0,
      active: true,
      kind: 'fly',
    };
  }, [flyToTarget, camera]);

  useFrame((_, dt) => {
    const a = anim.current;
    const ctrl = controls.current;
    if (!a?.active || !ctrl) return;
    a.t = Math.min(1, a.t + dt / 1.25);
    const k = 1 - (1 - a.t) ** 3;
    camera.position.lerpVectors(a.fromPos, a.toPos, k);
    ctrl.target.lerpVectors(a.fromTarget, a.toTarget, k);
    ctrl.update();
    if (a.t >= 1) {
      a.active = false;
      if (a.kind === 'preset') onPresetApplied();
      else onFlyToDone();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={40}
      maxDistance={12000}
      maxPolarAngle={Math.PI * 0.49}
      target={[...DEFAULT_CAMERA.target]}
    />
  );
}
