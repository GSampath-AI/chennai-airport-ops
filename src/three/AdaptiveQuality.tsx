import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { useUiStore, type GraphicsMode } from '@/core/store/uiStore';
import { useFpsStore } from './fpsStore';

const ORDER: GraphicsMode[] = ['Low', 'Medium', 'High'];

function rank(mode: GraphicsMode): number {
  return ORDER.indexOf(mode);
}

function clampToUser(auto: GraphicsMode, user: GraphicsMode): GraphicsMode {
  return rank(auto) <= rank(user) ? auto : user;
}

/**
 * Watches measured FPS and lowers effective graphics / DPR when the frame
 * budget is missed, then climbs back when headroom returns. Never exceeds
 * the user's Settings choice.
 */
export function AdaptiveQuality() {
  const userGraphics = useUiStore((s) => s.graphics);
  const fps = useFpsStore((s) => s.fps);
  const setAdaptive = useFpsStore((s) => s.setAdaptive);
  const setDpr = useThree((s) => s.setDpr);
  const tier = useRef<GraphicsMode>(userGraphics);
  const lowStreak = useRef(0);
  const highStreak = useRef(0);
  const lastApply = useRef(0);

  useEffect(() => {
    tier.current = userGraphics;
    setAdaptive({ effectiveGraphics: userGraphics, dprScale: 1 });
  }, [userGraphics, setAdaptive]);

  useEffect(() => {
    if (fps <= 0) return;

    if (fps < 28) {
      lowStreak.current += 1;
      highStreak.current = 0;
    } else if (fps > 48) {
      highStreak.current += 1;
      lowStreak.current = 0;
    } else {
      lowStreak.current = 0;
      highStreak.current = 0;
    }

    let next = tier.current;
    if (lowStreak.current >= 3 && rank(next) > 0) {
      next = ORDER[rank(next) - 1]!;
      lowStreak.current = 0;
    } else if (highStreak.current >= 6 && rank(next) < rank(userGraphics)) {
      next = ORDER[rank(next) + 1]!;
      highStreak.current = 0;
    }
    next = clampToUser(next, userGraphics);

    const now = performance.now();
    if (next === tier.current && now - lastApply.current < 400) return;
    tier.current = next;
    lastApply.current = now;

    const dprScale = next === 'Low' ? (fps < 20 ? 0.55 : 0.75) : next === 'Medium' ? 0.9 : 1;
    const baseMax = next === 'Low' ? 0.85 : next === 'Medium' ? 1.15 : 1.5;
    const dpr = Math.max(0.5, Math.min(baseMax, baseMax * dprScale));
    setDpr(dpr);
    setAdaptive({ effectiveGraphics: next, dprScale });
  }, [fps, userGraphics, setAdaptive, setDpr]);

  return null;
}
