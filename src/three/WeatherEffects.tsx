import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Fog, Points } from 'three';
import { useWeatherStore } from '@/core/store';
import { useUiStore } from '@/core/store/uiStore';

export function WeatherEffects() {
  const now = useWeatherStore((s) => s.now);
  const graphics = useUiStore((s) => s.graphics);
  const scene = useThree((s) => s.scene);
  const rain = now?.rain ?? false;
  const foggy = now?.fog ?? false;
  const visibility = now?.obs?.visibilityM ?? 8000;

  useEffect(() => {
    const fog = scene.fog;
    if (!(fog instanceof Fog)) return;
    if (foggy) {
      fog.color.set('#8b95a3');
      fog.near = 40;
      fog.far = Math.max(350, Math.min(visibility, 1800));
    } else if (rain) {
      fog.color.set('#1a2433');
      fog.near = 180;
      fog.far = 2800;
    } else {
      fog.color.set('#0a0e17');
      fog.near = 4000;
      fog.far = 18000;
    }
  }, [foggy, rain, scene, visibility]);

  if (!rain || graphics === 'Low') return null;
  return <Rain density={graphics === 'High' ? 450 : 180} />;
}

function Rain({ density }: { density: number }) {
  const ref = useRef<Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(density * 3);
    for (let i = 0; i < density; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 600;
      arr[i * 3 + 1] = Math.random() * 220;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 600;
    }
    return arr;
  }, [density]);

  useFrame((_, dt) => {
    const geo = ref.current?.geometry;
    const attr = geo?.getAttribute('position');
    if (!attr) return;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < density; i++) {
      arr[i * 3 + 1] -= dt * 80;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 220;
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={ref} position={[250, 40, -150]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#9ec4e0" size={1.6} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}
