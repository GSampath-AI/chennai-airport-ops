import { create } from 'zustand';

interface SimClockState {
  simTime: Date;
  playing: boolean;
  speed: number;
  setSimTime: (t: Date) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
}

export const useSimClockStore = create<SimClockState>((set) => ({
  simTime: new Date('2026-12-09T06:00:00+05:30'),
  playing: false,
  speed: 1,
  setSimTime: (t) => set({ simTime: t }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
}));
