import type { WeatherObs } from '@/core/schemas';

export type RunwayDirection = '07' | '25' | '12' | '30';

const RUNWAY_HEADING: Record<RunwayDirection, number> = {
  '07': 70,
  '25': 250,
  '12': 120,
  '30': 300,
};

/** Smallest angle between two compass headings, degrees. */
export function headingDelta(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** Active runway is the direction closest to the wind (landing into wind). */
export function activeRunwayFromWind(windDirDeg: number): RunwayDirection {
  let best: RunwayDirection = '07';
  let bestDelta = 360;
  for (const dir of Object.keys(RUNWAY_HEADING) as RunwayDirection[]) {
    const delta = headingDelta(windDirDeg, RUNWAY_HEADING[dir]);
    if (delta < bestDelta) {
      best = dir;
      bestDelta = delta;
    }
  }
  return best;
}

/** Latest observation at or before sim time. */
export function observationAt(series: WeatherObs[], simTimeMs: number): WeatherObs | null {
  if (series.length === 0) return null;
  let chosen: WeatherObs | null = null;
  for (const obs of series) {
    const t = Date.parse(obs.time);
    if (!Number.isFinite(t) || t > simTimeMs) continue;
    if (!chosen || t >= Date.parse(chosen.time)) chosen = obs;
  }
  return chosen ?? series[0]!;
}

export interface WeatherNow {
  obs: WeatherObs | null;
  activeRunway: RunwayDirection;
  rain: boolean;
  fog: boolean;
}

export function weatherAt(series: WeatherObs[], simTimeMs: number): WeatherNow {
  const obs = observationAt(series, simTimeMs);
  if (!obs) {
    return { obs: null, activeRunway: '07', rain: false, fog: false };
  }
  const rain = obs.conditions === 'Rain' || obs.conditions === 'Thunderstorm' || obs.precipMm >= 1;
  const fog = obs.conditions === 'Fog' || obs.visibilityM < 3000;
  return {
    obs,
    activeRunway: activeRunwayFromWind(obs.windDirDeg),
    rain,
    fog,
  };
}
