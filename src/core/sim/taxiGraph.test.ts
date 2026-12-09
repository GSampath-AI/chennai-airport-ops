import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TaxiGraphFileSchema } from '@/core/schemas';
import { samplePath } from './layout';
import { hitsTerminal, buildTaxiGraph, pathOnGraph, placeVehiclesOnApron } from './taxiGraph';
import type { Vec3 } from './types';

function loadGraph() {
  const raw = JSON.parse(
    fs.readFileSync(path.resolve('data/seed/taxi_graph.json'), 'utf8'),
  ) as unknown;
  return buildTaxiGraph(TaxiGraphFileSchema.parse(raw));
}

function standIds(): string[] {
  const stands = JSON.parse(
    fs.readFileSync(path.resolve('data/seed/stands.json'), 'utf8'),
  ) as Array<{ id: string }>;
  return stands.map((s) => s.id);
}

function samples(points: Vec3[]): Vec3[] {
  return [0, 0.25, 0.5, 0.75, 1].map((t) => samplePath(points, t).position);
}

describe('taxi graph routing', () => {
  const graph = loadGraph();

  it('samples a path by distance, not by segment count', () => {
    const mid = samplePath(
      [
        [0, 0, 0],
        [100, 0, 0],
        [101, 0, 0],
      ],
      0.5,
    ).position;
    expect(mid[0]).toBeGreaterThan(49);
    expect(mid[0]).toBeLessThan(52);
  });

  it('keeps every stand’s taxi and parking outside the terminal buildings', () => {
    const runways = ['RWY_07_25', 'RWY_12_30'];
    for (const standId of standIds()) {
      expect(graph.parking[standId], standId).toBeTruthy();
      expect(hitsTerminal(graph.parking[standId]!, graph.terminals, 12), standId).toBe(false);
      for (const runwayId of runways) {
        for (const phase of ['TaxiIn', 'TaxiOut', 'Pushback', 'AtGate'] as const) {
          const path = pathOnGraph(graph, phase, { standId, runwayId });
          for (const p of samples(path)) {
            expect(hitsTerminal(p, graph.terminals, 2), `${standId} ${runwayId} ${phase}`).toBe(
              false,
            );
          }
        }
        const taxi = pathOnGraph(graph, 'TaxiOut', { standId, runwayId });
        const end = taxi[taxi.length - 1]!;
        const poly = graph.runwayPolylines[runwayId]!;
        const near = poly.some((p) => Math.hypot(p[0] - end[0], p[2] - end[2]) < 100);
        expect(near, `${standId} reaches ${runwayId}`).toBe(true);
      }
    }
  });

  it('parks ground vehicles on taxiways, not inside a terminal', () => {
    const vehicles = placeVehiclesOnApron(
      Array.from({ length: 40 }, (_, i) => ({
        id: `V${i}`,
        position: [0, 0, 50] as Vec3,
      })),
      graph,
    );
    expect(vehicles.length).toBe(40);
    for (const v of vehicles) {
      expect(hitsTerminal(v.position, graph.terminals, 4)).toBe(false);
      expect(v.position[2]).toBeLessThan(-100);
    }
  });
});
