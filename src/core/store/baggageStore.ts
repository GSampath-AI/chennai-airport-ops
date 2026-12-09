import { create } from 'zustand';
import type { Bag, Belt } from '@/core/schemas';
import type { BaggageKpis, BagLive, BeltLive, BhsStage } from '@/core/sim/baggageModel';

interface BaggageState {
  bags: BagLive[];
  belts: BeltLive[];
  bhs: BhsStage[];
  kpis: BaggageKpis | null;
  searchQuery: string;
  selectedBagId: string | null;
  setFromSeed: (bags: Bag[], belts: Belt[]) => void;
  setLive: (payload: {
    bags: BagLive[] | Bag[];
    belts: BeltLive[] | Belt[];
    bhs?: BhsStage[];
    kpis?: BaggageKpis | null;
  }) => void;
  setSearchQuery: (q: string) => void;
  setSelectedBagId: (id: string | null) => void;
}

function asBagLive(bags: BagLive[] | Bag[]): BagLive[] {
  return bags.map((b) => {
    if ('flightNo' in b && 'direction' in b) return b as BagLive;
    const seed = b as Bag;
    return {
      id: seed.id,
      tag: seed.tag,
      flightId: seed.flightId,
      flightNo: '—',
      direction: 'departure' as const,
      status: seed.status,
      beltId: seed.beltId,
      history: seed.history,
      special: null,
    };
  });
}

function asBeltLive(belts: BeltLive[] | Belt[]): BeltLive[] {
  return belts.map((b) => {
    if ('bagsOnBelt' in b) return b as BeltLive;
    const seed = b as Belt;
    return {
      id: seed.id,
      label: seed.label,
      terminal: seed.terminal,
      poiRef: seed.poiRef,
      currentFlightId: seed.currentFlightId,
      currentFlightNo: null,
      firstBagMs: null,
      lastBagMs: null,
      bagsOnBelt: 0,
      bagsRemaining: 0,
      bagsTotal: 0,
      bagsCollected: 0,
    };
  });
}

export const useBaggageStore = create<BaggageState>((set) => ({
  bags: [],
  belts: [],
  bhs: [],
  kpis: null,
  searchQuery: '',
  selectedBagId: null,
  setFromSeed: (bags, belts) =>
    set({ bags: asBagLive(bags), belts: asBeltLive(belts) }),
  setLive: (payload) =>
    set({
      bags: asBagLive(payload.bags),
      belts: asBeltLive(payload.belts),
      bhs: payload.bhs ?? [],
      kpis: payload.kpis ?? null,
    }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedBagId: (selectedBagId) => set({ selectedBagId }),
}));
