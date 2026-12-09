import { create } from 'zustand';
import type { Equipment, Staff, Vehicle } from '@/core/schemas';

interface ResourcesState {
  staff: Staff[];
  vehicles: Vehicle[];
  equipment: Equipment[];
  setResources: (payload: { staff: Staff[]; vehicles: Vehicle[]; equipment: Equipment[] }) => void;
}

export const useResourcesStore = create<ResourcesState>((set) => ({
  staff: [],
  vehicles: [],
  equipment: [],
  setResources: (payload) => set(payload),
}));
