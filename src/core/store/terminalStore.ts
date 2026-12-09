import { create } from 'zustand';
import type { QueuePoint, Zone } from '@/core/schemas';
import type { CrowdHistoryPoint, ZoneOccupancy } from '@/core/sim/crowdModel';
import type { QueueLive } from '@/core/sim/queueModel';

interface TerminalState {
  zones: Zone[];
  queuePoints: QueuePoint[];
  occupancy: ZoneOccupancy[];
  queueLive: QueueLive[];
  crowdHistory: CrowdHistoryPoint[];
  setZones: (zones: Zone[]) => void;
  setQueuePoints: (queuePoints: QueuePoint[]) => void;
  setOccupancy: (occupancy: ZoneOccupancy[]) => void;
  setQueueLive: (queueLive: QueueLive[]) => void;
  setCrowdHistory: (crowdHistory: CrowdHistoryPoint[]) => void;
}

export const useTerminalStore = create<TerminalState>((set) => ({
  zones: [],
  queuePoints: [],
  occupancy: [],
  queueLive: [],
  crowdHistory: [],
  setZones: (zones) => set({ zones }),
  setQueuePoints: (queuePoints) => set({ queuePoints }),
  setOccupancy: (occupancy) => set({ occupancy }),
  setQueueLive: (queueLive) => set({ queueLive }),
  setCrowdHistory: (crowdHistory) => set({ crowdHistory }),
}));
