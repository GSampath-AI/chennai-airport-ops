/**
 * Reads taxi-route strips and stand/terminal meshes from the Draco GLB
 * and writes a compact centerline graph for the sim.
 *
 * Usage: npm run extract:taxi
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

type Vec3 = [number, number, number];

interface RawEdge {
  id: string;
  name: string;
  type: string;
  standId: string | null;
  points: Vec3[];
}

interface TerminalBox {
  id: string;
  min: [number, number];
  max: [number, number];
}

function standIdFromName(name: string): string | null {
  const m = name.match(/^(Stand_.+?)_(?:Link_)?E\d+$/);
  return m?.[1] ?? null;
}

function transformPoint(m: number[], x: number, y: number, z: number): Vec3 {
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
  ];
}

/** Average vertices along the long axis so a strip becomes a centerline. */
function centerline(points: Vec3[]): Vec3[] {
  if (points.length === 0) return [];
  let cx = 0;
  let cz = 0;
  for (const p of points) {
    cx += p[0];
    cz += p[2];
  }
  cx /= points.length;
  cz /= points.length;

  let xx = 0;
  let xz = 0;
  let zz = 0;
  for (const p of points) {
    const dx = p[0] - cx;
    const dz = p[2] - cz;
    xx += dx * dx;
    xz += dx * dz;
    zz += dz * dz;
  }
  const theta = 0.5 * Math.atan2(2 * xz, xx - zz);
  const dx = Math.cos(theta);
  const dz = Math.sin(theta);

  let min = Infinity;
  let max = -Infinity;
  const proj: number[] = [];
  for (const p of points) {
    const t = (p[0] - cx) * dx + (p[2] - cz) * dz;
    proj.push(t);
    if (t < min) min = t;
    if (t > max) max = t;
  }
  const span = max - min;
  if (span < 1) {
    return [[Math.round(cx * 10) / 10, 0, Math.round(cz * 10) / 10]];
  }

  const bins = span > 40 ? 6 : 2;
  const sums = Array.from({ length: bins }, () => ({ x: 0, z: 0, c: 0 }));
  points.forEach((p, i) => {
    const u = (proj[i]! - min) / span;
    const b = Math.min(bins - 1, Math.max(0, Math.floor(u * bins)));
    const s = sums[b]!;
    s.x += p[0];
    s.z += p[2];
    s.c += 1;
  });
  const line = sums
    .filter((s) => s.c > 0)
    .map((s): Vec3 => [Math.round((s.x / s.c) * 10) / 10, 0, Math.round((s.z / s.c) * 10) / 10]);

  if (line.length <= 2) return line;
  const a = line[0]!;
  const b = line[line.length - 1]!;
  const abx = b[0] - a[0];
  const abz = b[2] - a[2];
  const abLen = Math.hypot(abx, abz) || 1;
  const maxOff = Math.max(
    ...line.map((p) => {
      const t = ((p[0] - a[0]) * abx + (p[2] - a[2]) * abz) / (abLen * abLen);
      const px = a[0] + abx * t;
      const pz = a[2] + abz * t;
      return Math.hypot(p[0] - px, p[2] - pz);
    }),
  );
  if (maxOff < 2) return [a, b];
  return line;
}

function meshPoints(node: import('@gltf-transform/core').Node): Vec3[] {
  const mesh = node.getMesh();
  if (!mesh) return [];
  const world = node.getWorldMatrix();
  const out: Vec3[] = [];
  for (const prim of mesh.listPrimitives()) {
    const attr = prim.getAttribute('POSITION');
    const arr = attr?.getArray();
    if (!arr) continue;
    const step = Math.max(1, Math.floor(arr.length / 3 / 400));
    for (let i = 0; i < arr.length; i += 3 * step) {
      out.push(transformPoint(world, arr[i] ?? 0, arr[i + 1] ?? 0, arr[i + 2] ?? 0));
    }
  }
  return out;
}

function centroid(points: Vec3[]): Vec3 | null {
  if (points.length === 0) return null;
  let x = 0;
  let z = 0;
  for (const p of points) {
    x += p[0];
    z += p[2];
  }
  return [Math.round((x / points.length) * 10) / 10, 0, Math.round((z / points.length) * 10) / 10];
}

function bounds(points: Vec3[]): { min: [number, number]; max: [number, number] } | null {
  if (points.length === 0) return null;
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (const p of points) {
    if (p[0] < minX) minX = p[0];
    if (p[2] < minZ) minZ = p[2];
    if (p[0] > maxX) maxX = p[0];
    if (p[2] > maxZ) maxZ = p[2];
  }
  return {
    min: [Math.round(minX * 10) / 10, Math.round(minZ * 10) / 10],
    max: [Math.round(maxX * 10) / 10, Math.round(maxZ * 10) / 10],
  };
}

async function main(): Promise<void> {
  const glbPath = path.resolve('public/models/Chennai_Airport.glb');
  if (!fs.existsSync(glbPath)) {
    console.error(`GLB not found: ${glbPath}`);
    process.exit(1);
  }

  const io = new NodeIO().registerExtensions([KHRDracoMeshCompression]).registerDependencies({
    'draco3d.decoder': await draco3d.createDecoderModule(),
  });

  console.log('Decoding GLB…');
  const doc = await io.read(glbPath);
  const root = doc.getRoot();

  const edges: RawEdge[] = [];
  const stands: Record<string, Vec3> = {};
  const terminals: TerminalBox[] = [];
  const typeCounts: Record<string, number> = {};

  for (const node of root.listNodes()) {
    const extras = node.getExtras();
    const type = typeof extras.type === 'string' ? extras.type : '';
    const name = node.getName();

    if (type === 'taxi_route') {
      const pts = centerline(meshPoints(node));
      if (pts.length === 0) continue;
      const edgeId = typeof extras.edge_id === 'string' ? extras.edge_id : name;
      const edgeType = typeof extras.edge_type === 'string' ? extras.edge_type : 'taxiway';
      typeCounts[edgeType] = (typeCounts[edgeType] ?? 0) + 1;
      edges.push({
        id: edgeId,
        name,
        type: edgeType,
        standId: standIdFromName(name),
        points: pts,
      });
      continue;
    }

    if (type === 'stand' && name.startsWith('Stand_') && !name.includes('_LeadIn') && !name.includes('_Link') && !name.includes('_StopBar')) {
      const c = centroid(meshPoints(node));
      if (c) stands[name] = c;
      continue;
    }

    if (name.endsWith('_Floor_Slab')) {
      const id = name.startsWith('T1') ? 'T1' : name.startsWith('T2') ? 'T2' : name.startsWith('T4') ? 'T4' : '';
      if (!id) continue;
      const box = bounds(meshPoints(node));
      if (!box) continue;
      const prev = terminals.find((t) => t.id === id);
      if (!prev) terminals.push({ id, ...box });
      else {
        prev.min = [Math.min(prev.min[0], box.min[0]), Math.min(prev.min[1], box.min[1])];
        prev.max = [Math.max(prev.max[0], box.max[0]), Math.max(prev.max[1], box.max[1])];
      }
    }
  }

  const runwayLines: Record<string, Vec3[]> = {};
  for (const node of root.listNodes()) {
    const name = node.getName();
    if (name !== 'Runway_07_25_Surface' && name !== 'Runway_12_30_Surface') continue;
    const line = centerline(meshPoints(node));
    const id = name.includes('07_25') ? 'RWY_07_25' : 'RWY_12_30';
    runwayLines[id] = line.length >= 2 && line[0]![0] <= line[line.length - 1]![0] ? line : [...line].reverse();
    const a = runwayLines[id]![0];
    const b = runwayLines[id]![runwayLines[id]!.length - 1];
    if (a && b) {
      console.log(
        `${id} centerline ${Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]))} m`,
        a,
        b,
      );
    }
  }

  const file = {
    edges: edges.map((e) => ({
      id: e.id,
      name: e.name,
      type: e.type,
      standId: e.standId,
      points: e.points,
    })),
    stands,
    runways: {
      RWY_07_25: runwayLines.RWY_07_25 ?? [],
      RWY_12_30: runwayLines.RWY_12_30 ?? [],
    },
    terminals,
  };

  const json = JSON.stringify(file);
  const targets = [
    path.resolve('data/seed/taxi_graph.json'),
    path.resolve('public/data/seed/taxi_graph.json'),
  ];
  for (const t of targets) {
    fs.mkdirSync(path.dirname(t), { recursive: true });
    fs.writeFileSync(t, json);
  }

  console.log(`Edges: ${edges.length}`);
  console.log('Edge types:', typeCounts);
  console.log(`Stands with centroids: ${Object.keys(stands).length}`);
  console.log(`Terminals: ${terminals.map((t) => t.id).join(', ')}`);
  console.log(
    `RWY 07/25 points: ${file.runways.RWY_07_25.length}, RWY 12/30 points: ${file.runways.RWY_12_30.length}`,
  );
  console.log('Terminals:', terminals);
  console.log(`Wrote ${targets[0]} (${(json.length / 1024).toFixed(0)} KB)`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
