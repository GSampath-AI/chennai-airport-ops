import { create } from 'zustand';
import type { WeatherObs } from '@/core/schemas';
import type { WeatherNow } from '@/core/ops/weather';

interface WeatherState {
  series: WeatherObs[];
  now: WeatherNow | null;
  setWeather: (payload: { series: WeatherObs[]; now: WeatherNow | null }) => void;
}

export const useWeatherStore = create<WeatherState>((set) => ({
  series: [],
  now: null,
  setWeather: (payload) => set(payload),
}));
