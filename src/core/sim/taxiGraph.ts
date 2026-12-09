import type { Vec3 } from './types';
import { samplePath } from './layout';
import type { LifecyclePhase } from './types';

export interface TaxiGraphFile {
  edges: Array<{
    id: string;
    name: string;
    type: string;
    standId: string | null;
    points: Vec3[];
  }>;
  stands: Record<string, Vec3>;
  runways: Record<string, Vec3[]>;
  terminals: Array<{ id: string; min: [number, number]; max: [number, number] }>;
}

interface AdjLink {
  to: number;
  w: number;
  points: Vec3[];
}

export interface BuiltTaxiGraph {
  nodes: Vec3[];
  adj: AdjLink[][];
  terminals: TaxiGraphFile['terminals'];
  runwayPolylines: Record<string, Vec3[]>;
  runwayNodes: Record<string, number[]>;
  parking: Record<string, Vec3>;
  standNode: Record<string, number>;
  apron: Vec3[];
  routeCache: Record<string, Vec3[]>;
}

const CLEAR_M = 20;

function dist(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t];
}

export function hitsTerminal(
  p: Vec3,
  terminals: TaxiGraphFile['terminals'],
  margin: number,
): boolean {
  for (const t of terminals) {
    if (
      p[0] >= t.min[0] - margin &&
      p[0] <= t.max[0] + margin &&
      p[2] >= t.min[1] - margin &&
      p[2] <= t.max[1] + margin
    ) {
      return true;
    }
  }
  return false;
}

function addNode(nodes: Vec3[], p: Vec3, weld: number): number {
  const w2 = weld * weld;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    const dx = n[0] - p[0];
    const dz = n[2] - p[2];
    if (dx * dx + dz * dz <= w2) return i;
  }
  nodes.push([p[0], 0, p[2]]);
  return nodes.length - 1;
}

function ensureAdj(adj: AdjLink[][], n: number): void {
  while (adj.length < n) adj.push([]);
}

function link(adj: AdjLink[][], nodes: Vec3[], a: number, b: number, points: Vec3[]): void {
  if (a === b) return;
  ensureAdj(adj, nodes.length);
  if (adj[a]!.some((l) => l.to === b)) return;
  const w = Math.max(dist(nodes[a]!, nodes[b]!), 0.5);
  const forward = points.length >= 2 ? points : [nodes[a]!, nodes[b]!];
  adj[a]!.push({ to: b, w, points: forward });
  adj[b]!.push({ to: a, w, points: [...forward].reverse() });
}

function resample(poly: Vec3[], step: number): Vec3[] {
  if (poly.length < 2) return poly.map((p) => [p[0], 0, p[2]] as Vec3);
  const out: Vec3[] = [];
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1]!;
    const b = poly[i]!;
    const len = dist(a, b);
    const n = Math.max(1, Math.round(len / step));
    for (let k = 0; k < n; k++) out.push(lerp(a, b, k / n));
  }
  const last = poly[poly.length - 1]!;
  out.push([last[0], 0, last[2]]);
  return out;
}

function nearest(nodes: Vec3[], p: Vec3, maxDist: number): number {
  let best = -1;
  let bestD = maxDist;
  for (let i = 0; i < nodes.length; i++) {
    const d = dist(nodes[i]!, p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function nearestClear(
  nodes: Vec3[],
  p: Vec3,
  terminals: TaxiGraphFile['terminals'],
): number {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    if (hitsTerminal(nodes[i]!, terminals, 8)) continue;
    const d = dist(nodes[i]!, p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function segmentHits(
  a: Vec3,
  b: Vec3,
  terminals: TaxiGraphFile['terminals'],
): boolean {
  for (let i = 0; i <= 6; i++) {
    if (hitsTerminal(lerp(a, b, i / 6), terminals, 4)) return true;
  }
  return false;
}

function bridgeGaps(
  nodes: Vec3[],
  adj: AdjLink[][],
  terminals: TaxiGraphFile['terminals'],
): void {
  const maxGap = 50;
  for (let pass = 0; pass < 8; pass++) {
    const seen = new Array<boolean>(nodes.length).fill(false);
    const comps: number[][] = [];
    for (let i = 0; i < nodes.length; i++) {
      if (seen[i]) continue;
      const stack = [i];
      const comp: number[] = [];
      seen[i] = true;
      while (stack.length > 0) {
        const u = stack.pop()!;
        comp.push(u);
        for (const hop of adj[u] ?? []) {
          if (!seen[hop.to]) {
            seen[hop.to] = true;
            stack.push(hop.to);
          }
        }
      }
      comps.push(comp);
    }
    if (comps.length <= 1) return;
    comps.sort((a, b) => b.length - a.length);
    const main = comps[0]!;
    let linked = false;
    for (const comp of comps.slice(1)) {
      let best = Infinity;
      let pair: [number, number] = [-1, -1];
      for (const u of comp) {
        for (const v of main) {
          const d = dist(nodes[u]!, nodes[v]!);
          if (d < best) {
            best = d;
            pair = [u, v];
          }
        }
      }
      if (
        pair[0] >= 0 &&
        best <= maxGap &&
        !segmentHits(nodes[pair[0]]!, nodes[pair[1]]!, terminals)
      ) {
        link(adj, nodes, pair[0], pair[1], [nodes[pair[0]]!, nodes[pair[1]]!]);
        linked = true;
      }
    }
    if (!linked) return;
  }
}

function retreat(
  from: Vec3,
  toward: Vec3,
  terminals: TaxiGraphFile['terminals'],
): Vec3 {
  const len = dist(from, toward);
  if (len < 1) return [from[0], 0, from[2]];
  const steps = Math.ceil(len / 4);
  for (let i = 0; i <= steps; i++) {
    const p = lerp(from, toward, i / steps);
    if (!hitsTerminal(p, terminals, CLEAR_M)) return p;
  }
  return lerp(from, toward, 1);
}

function distancesFrom(graph: BuiltTaxiGraph, start: number): number[] {
  const n = graph.nodes.length;
  const distArr = new Array<number>(n).fill(Infinity);
  const used = new Array<boolean>(n).fill(false);
  if (start < 0 || start >= n) return distArr;
  distArr[start] = 0;
  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (!used[i] && distArr[i]! < best) {
        best = distArr[i]!;
        u = i;
      }
    }
    if (u < 0) break;
    used[u] = true;
    for (const link of graph.adj[u] ?? []) {
      const nd = distArr[u]! + link.w;
      if (nd < distArr[link.to]!) distArr[link.to] = nd;
    }
  }
  return distArr;
}

function expand(graph: BuiltTaxiGraph, nodePath: number[]): Vec3[] {
  if (nodePath.length === 0) return [];
  const out: Vec3[] = [[...graph.nodes[nodePath[0]!]!]];
  for (let i = 0; i < nodePath.length - 1; i++) {
    const link = graph.adj[nodePath[i]!]?.find((l) => l.to === nodePath[i + 1]);
    const pts = link?.points ?? [graph.nodes[nodePath[i + 1]!]!];
    for (const p of pts) {
      const last = out[out.length - 1]!;
      if (dist(last, p) > 0.8) out.push([p[0], 0, p[2]]);
    }
  }
  return out;
}

function extendPoint(poly: Vec3[], which: 'start' | 'end', meters: number): Vec3 {
  const b = which === 'start' ? poly[0]! : poly[poly.length - 1]!;
  const a = which === 'start' ? poly[Math.min(1, poly.length - 1)]! : poly[Math.max(0, poly.length - 2)]!;
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz) || 1;
  return [b[0] + (dx / len) * meters, 0, b[2] + (dz / len) * meters];
}

export function buildTaxiGraph(file: TaxiGraphFile): BuiltTaxiGraph {
  const nodes: Vec3[] = [];
  const adj: AdjLink[][] = [];
  const runwayPolylines: Record<string, Vec3[]> = {};
  const runwayNodes: Record<string, number[]> = {};

  for (const [id, raw] of Object.entries(file.runways)) {
    if (raw.length < 2) continue;
    const sampled = resample(raw, 90);
    const ids: number[] = [];
    for (const p of sampled) ids.push(addNode(nodes, p, 2));
    ensureAdj(adj, nodes.length);
    for (let i = 1; i < ids.length; i++) {
      link(adj, nodes, ids[i - 1]!, ids[i]!, [nodes[ids[i - 1]!]!, nodes[ids[i]!]!]);
    }
    runwayPolylines[id] = sampled;
    runwayNodes[id] = ids;
  }

  for (const edge of file.edges) {
    if (edge.points.length < 2) continue;
    const a = addNode(nodes, edge.points[0]!, 8);
    const b = addNode(nodes, edge.points[edge.points.length - 1]!, 8);
    ensureAdj(adj, nodes.length);
    link(adj, nodes, a, b, edge.points);
  }

  const runwayIds = Object.values(runwayNodes).flat();
  for (const edge of file.edges) {
    if (edge.type !== 'runway_exit' || edge.points.length < 2) continue;
    for (const p of [edge.points[0]!, edge.points[edge.points.length - 1]!]) {
      let best = -1;
      let bestD = 70;
      for (const id of runwayIds) {
        const d = dist(nodes[id]!, p);
        if (d < bestD) {
          bestD = d;
          best = id;
        }
      }
      if (best >= 0) {
        const from = addNode(nodes, p, 8);
        ensureAdj(adj, nodes.length);
        link(adj, nodes, from, best, [nodes[from]!, nodes[best]!]);
      }
    }
  }

  bridgeGaps(nodes, adj, file.terminals);

  const parking: Record<string, Vec3> = {};
  const standNode: Record<string, number> = {};
  const modelIds = Object.keys(file.stands);

  for (const standId of modelIds) {
    const standEdges = file.edges.filter((e) => e.standId === standId && e.points.length >= 2);
    const ends: Vec3[] = [];
    for (const e of standEdges) {
      ends.push(e.points[0]!, e.points[e.points.length - 1]!);
    }

    let gate = -1;
    let park: Vec3;

    if (ends.length > 0) {
      let dead = ends[0]!;
      let deadScore = Infinity;
      for (const p of ends) {
        const n = nearest(nodes, p, 12);
        const deg = n >= 0 ? (adj[n]?.length ?? 0) : 0;
        const score = deg * 10000 - p[2];
        if (score < deadScore) {
          deadScore = score;
          dead = p;
        }
      }
      let toward = ends[0]!;
      let far = -1;
      for (const p of ends) {
        const d = dist(dead, p);
        if (d > far) {
          far = d;
          toward = p;
        }
      }
      park = retreat(dead, toward, file.terminals);
      gate = nearest(nodes, toward, 15);
    } else {
      const c = file.stands[standId] ?? ([0, 0, 0] as Vec3);
      gate = nearestClear(nodes, c, file.terminals);
      park = gate >= 0 ? retreat(c, nodes[gate]!, file.terminals) : [c[0], 0, c[2]];
    }

    if (hitsTerminal(park, file.terminals, CLEAR_M)) {
      const clear = nearestClear(nodes, park, file.terminals);
      if (clear >= 0) {
        gate = clear;
        park = nodes[clear]!;
      }
    }

    if (gate < 0) gate = nearest(nodes, park, 4000);
    if (gate < 0) continue;
    parking[standId] = park;
    standNode[standId] = gate;
  }

  const estimated = modelIds.filter((id) => id.startsWith('Stand_Est_')).sort();
  estimated.forEach((modelId, i) => {
    const seedId = `Stand_Est_${String(i + 1).padStart(2, '0')}`;
    if (parking[modelId]) parking[seedId] = parking[modelId]!;
    if (standNode[modelId] != null) standNode[seedId] = standNode[modelId]!;
  });
  const unnumbered = modelIds.find((id) => id.includes('UNNUMBERED'));
  if (unnumbered && parking[unnumbered]) {
    parking.Stand_T2_Unnumbered = parking[unnumbered]!;
    standNode.Stand_T2_Unnumbered = standNode[unnumbered]!;
  }

  const apron: Vec3[] = [];
  for (const edge of file.edges) {
    if (edge.type !== 'taxiway' && edge.type !== 'taxilane') continue;
    if (edge.points.length < 2) continue;
    const mid = lerp(edge.points[0]!, edge.points[edge.points.length - 1]!, 0.5);
    if (!hitsTerminal(mid, file.terminals, 8)) apron.push(mid);
  }

  return {
    nodes,
    adj,
    terminals: file.terminals,
    runwayPolylines,
    runwayNodes,
    parking,
    standNode,
    apron,
    routeCache: {},
  };
}

function taxiPolyline(graph: BuiltTaxiGraph, standId: string | null, runwayId: string): Vec3[] {
  const standKey =
    standId && graph.standNode[standId] != null
      ? standId
      : (Object.keys(graph.standNode)[0] ?? '');
  const cacheKey = `${standKey}|${runwayId}`;
  const cached = graph.routeCache[cacheKey];
  if (cached) return cached;

  const start = graph.standNode[standKey];
  const rNodes = graph.runwayNodes[runwayId] ?? [];
  const park = graph.parking[standKey] ?? graph.nodes[start ?? 0] ?? ([0, 0, 0] as Vec3);
  if (start == null || rNodes.length === 0) {
    graph.routeCache[cacheKey] = [park];
    return graph.routeCache[cacheKey]!;
  }

  const distArr = distancesFrom(graph, start);
  let goal = rNodes[0]!;
  let best = Infinity;
  for (const n of rNodes) {
    if (distArr[n]! < best) {
      best = distArr[n]!;
      goal = n;
    }
  }

  if (!Number.isFinite(best)) {
    graph.routeCache[cacheKey] = [park];
    return graph.routeCache[cacheKey]!;
  }

  const prev = new Array<number>(graph.nodes.length).fill(-1);
  const seen = new Array<boolean>(graph.nodes.length).fill(false);
  const dist2 = new Array<number>(graph.nodes.length).fill(Infinity);
  dist2[start] = 0;
  for (let iter = 0; iter < graph.nodes.length; iter++) {
    let u = -1;
    let bd = Infinity;
    for (let i = 0; i < dist2.length; i++) {
      if (!seen[i] && dist2[i]! < bd) {
        bd = dist2[i]!;
        u = i;
      }
    }
    if (u < 0 || u === goal) break;
    seen[u] = true;
    for (const hop of graph.adj[u] ?? []) {
      const nd = dist2[u]! + hop.w;
      if (nd < dist2[hop.to]!) {
        dist2[hop.to] = nd;
        prev[hop.to] = u;
      }
    }
  }
  const nodePath: number[] = [];
  for (let u = goal; u >= 0; u = prev[u] ?? -1) {
    nodePath.push(u);
    if (u === start) break;
  }
  nodePath.reverse();
  const line = nodePath[0] === start ? expand(graph, nodePath) : [park];
  graph.routeCache[cacheKey] = line;
  return line;
}

export function pathOnGraph(
  graph: BuiltTaxiGraph,
  phase: LifecyclePhase,
  opts: { standId: string | null; runwayId: string | null },
): Vec3[] {
  const runwayId =
    opts.runwayId && graph.runwayPolylines[opts.runwayId] ? opts.runwayId : 'RWY_07_25';
  const poly = graph.runwayPolylines[runwayId];
  const standKey =
    opts.standId && graph.parking[opts.standId] ? opts.standId : Object.keys(graph.parking)[0];
  const parking = (standKey && graph.parking[standKey]) || ([0, 0, 0] as Vec3);
  if (!poly || poly.length < 2) return [parking, parking];

  const toRunway = taxiPolyline(graph, standKey ?? null, runwayId);
  const junction = toRunway[0] ?? parking;
  const runwayEnd = toRunway[toRunway.length - 1] ?? poly[0]!;
  const toStand = [...toRunway].reverse();

  switch (phase) {
    case 'Inbound':
      return [extendPoint(poly, 'start', 450), poly[0]!];
    case 'Landing':
      return slicePoly(poly, poly[0]!, runwayEnd);
    case 'TaxiIn':
      return dedupe([...toStand, parking]);
    case 'AtGate':
    case 'Boarding':
    case 'Scheduled':
    case 'Delayed':
      return [parking, parking];
    case 'Pushback':
      return [parking, junction];
    case 'TaxiOut':
      return dedupe(toRunway);
    case 'TakeOff':
      return slicePoly(poly, runwayEnd, poly[poly.length - 1]!);
    case 'Departed':
      return [poly[poly.length - 1]!, extendPoint(poly, 'end', 450)];
    default:
      return [parking, parking];
  }
}

function dedupe(points: Vec3[]): Vec3[] {
  const out: Vec3[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || dist(last, p) > 0.8) out.push(p);
  }
  return out.length > 0 ? out : [[0, 0, 0]];
}

function slicePoly(poly: Vec3[], from: Vec3, to: Vec3): Vec3[] {
  const ta = sampleProgress(poly, from);
  const tb = sampleProgress(poly, to);
  const lo = Math.min(ta, tb);
  const hi = Math.max(ta, tb);
  const pts: Vec3[] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const t = lo + ((hi - lo) * i) / steps;
    pts.push(samplePath(poly, t).position);
  }
  if (ta > tb) pts.reverse();
  return dedupe(pts);
}

function sampleProgress(poly: Vec3[], p: Vec3): number {
  let total = 0;
  const seg: number[] = [];
  for (let i = 1; i < poly.length; i++) {
    const L = dist(poly[i - 1]!, poly[i]!);
    seg.push(L);
    total += L;
  }
  if (total < 1) return 0;
  let best = 0;
  let bestD = Infinity;
  let acc = 0;
  for (let i = 0; i < seg.length; i++) {
    const a = poly[i]!;
    const b = poly[i + 1]!;
    const L = seg[i] || 1;
    const raw = ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / (L * L);
    const t = Math.min(1, Math.max(0, raw));
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[2] + (b[2] - a[2]) * t;
    const d = (x - p[0]) ** 2 + (z - p[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = (acc + L * t) / total;
    }
    acc += L;
  }
  return best;
}

export function placeVehiclesOnApron<T extends { position: Vec3 }>(
  vehicles: T[],
  graph: BuiltTaxiGraph,
): T[] {
  if (graph.apron.length === 0) return vehicles;
  return vehicles.map((v, i) => ({
    ...v,
    position: graph.apron[i % graph.apron.length]!,
  }));
}
