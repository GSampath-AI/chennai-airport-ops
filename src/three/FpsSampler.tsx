import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useFpsStore } from './fpsStore';

/** Runs inside Canvas; publishes FPS to the DOM HUD via zustand. */
export function FpsSampler() {
  const setFps = useFpsStore((s) => s.setFps);
  const frames = useRef(0);
  const last = useRef(performance.now());

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    if (now - last.current >= 500) {
      const fps = Math.round((frames.current * 1000) / (now - last.current));
      setFps(fps);
      (window as unknown as { __maaFps?: number }).__maaFps = fps;
      frames.current = 0;
      last.current = now;
    }
  });

  return null;
}
