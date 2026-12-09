import { create } from 'zustand';
import type { Aircraft, Flight } from '@/core/schemas';

interface FlightsState {
  flights: Flight[];
  aircraft: Aircraft[];
  selectedFlightId: string | null;
  setFlights: (flights: Flight[]) => void;
  setAircraft: (aircraft: Aircraft[]) => void;
  setSelectedFlightId: (id: string | null) => void;
}

export const useFlightsStore = create<FlightsState>((set) => ({
  flights: [],
  aircraft: [],
  selectedFlightId: null,
  setFlights: (flights) => set({ flights }),
  setAircraft: (aircraft) => set({ aircraft }),
  setSelectedFlightId: (id) => set({ selectedFlightId: id }),
}));
