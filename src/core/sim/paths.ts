import { samplePath } from './layout';
import { pathOnGraph, type BuiltTaxiGraph } from './taxiGraph';
import type { LifecyclePhase, SimLayout, Vec3 } from './types';

export function standPosition(layout: SimLayout, standId: string | null): Vec3 {
  if (standId && layout.stands[standId]) return layout.stands[standId]!;
  return [250, 0, -200];
}

export function pathForPhase(
  layout: SimLayout,
  phase: LifecyclePhase,
  opts: { standId: string | null; runwayId: string | null; direction: 'arrival' | 'departure' },
  graph?: BuiltTaxiGraph | null,
): Vec3[] {
  if (graph) return pathOnGraph(graph, phase, opts);
  const runwayId = opts.runwayId ?? 'RWY_07_25';
  const rwy = layout.runways[runwayId] ?? layout.runways.RWY_07_25!;
  const stand = standPosition(layout, opts.standId);
  const approach = layout.approach[runwayId] ?? layout.approach.RWY_07_25!;
  const climb = layout.departureClimb[runwayId] ?? layout.departureClimb.RWY_07_25!;
  const mid: Vec3 = [
    (rwy.thresholdA[0] + rwy.thresholdB[0]) / 2,
    0,
    (rwy.thresholdA[2] + rwy.thresholdB[2]) / 2,
  ];
  const apronEntry: Vec3 = [(stand[0] + rwy.holdA[0]) / 2, 0, (stand[2] + rwy.holdA[2]) / 2];

  switch (phase) {
    case 'Inbound':
      return [approach, rwy.thresholdA];
    case 'Landing':
      return [rwy.thresholdA, mid, rwy.thresholdB];
    case 'TaxiIn':
      return [rwy.thresholdB, rwy.holdB, apronEntry, stand];
    case 'AtGate':
    case 'Boarding':
    case 'Scheduled':
      return [stand, stand];
    case 'Pushback':
      return [stand, apronEntry];
    case 'TaxiOut':
      return [apronEntry, rwy.holdA, rwy.thresholdA];
    case 'TakeOff':
      return [rwy.thresholdA, mid, rwy.thresholdB];
    case 'Departed':
      return [rwy.thresholdB, climb];
    default:
      return opts.direction === 'arrival' ? [approach] : [stand];
  }
}

export { samplePath };
