import { create } from 'zustand';
import type { AircraftMotion, RunwayOccupancy } from '@/core/sim/types';

interface AircraftMotionState {
  motions: AircraftMotion[];
  runways: RunwayOccupancy[];
  setMotions: (motions: AircraftMotion[]) => void;
  setRunways: (runways: RunwayOccupancy[]) => void;
}

export const useAircraftMotionStore = create<AircraftMotionState>((set) => ({
  motions: [],
  runways: [],
  setMotions: (motions) => set({ motions }),
  setRunways: (runways) => set({ runways }),
}));
