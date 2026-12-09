import { create } from 'zustand';
import type { GraphicsMode } from '@/core/store/uiStore';

interface FpsState {
  fps: number;
  /** Cap used for drawing; never above the user's graphics setting. */
  effectiveGraphics: GraphicsMode;
  /** Multiplier applied to the mode's DPR range (0.5–1). */
  dprScale: number;
  setFps: (fps: number) => void;
  setAdaptive: (patch: { effectiveGraphics: GraphicsMode; dprScale: number }) => void;
}

function initialGraphics(): GraphicsMode {
  if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
    return 'Low';
  }
  return 'Medium';
}

export const useFpsStore = create<FpsState>((set) => ({
  fps: 0,
  effectiveGraphics: initialGraphics(),
  dprScale: 1,
  setFps: (fps) => set({ fps }),
  setAdaptive: (patch) => set(patch),
}));
