/**
 * Lists node names (and extras.type when present) from a GLB without decoding Draco meshes.
 * Usage: npm run inspect:glb -- public/models/Chennai_Airport.glb
 */
import fs from 'node:fs';
import path from 'node:path';

interface GlbNode {
  name?: string;
  extras?: Record<string, unknown>;
  mesh?: number;
  children?: number[];
}

interface GlbJson {
  nodes?: GlbNode[];
  meshes?: unknown[];
  materials?: unknown[];
  scenes?: unknown[];
}

function readGlbJson(filePath: string): GlbJson {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 20) throw new Error('File too small to be a GLB');
  const magic = buf.toString('utf8', 0, 4);
  if (magic !== 'glTF') throw new Error(`Not a GLB (magic=${magic})`);

  const jsonChunkLength = buf.readUInt32LE(12);
  const jsonChunkType = buf.readUInt32LE(16);
  // 0x4E4F534A = JSON
  if (jsonChunkType !== 0x4e4f534a) {
    throw new Error(`Unexpected first chunk type: 0x${jsonChunkType.toString(16)}`);
  }
  const jsonStart = 20;
  const jsonText = buf.subarray(jsonStart, jsonStart + jsonChunkLength).toString('utf8');
  return JSON.parse(jsonText) as GlbJson;
}

function main(): void {
  const target = process.argv[2] ?? 'public/models/Chennai_Airport.glb';
  const resolved = path.resolve(target);
  if (!fs.existsSync(resolved)) {
    console.error(`GLB not found: ${resolved}`);
    process.exit(1);
  }

  const stat = fs.statSync(resolved);
  const gltf = readGlbJson(resolved);
  const nodes = gltf.nodes ?? [];

  const named = nodes
    .map((n, i) => ({
      index: i,
      name: n.name ?? `(unnamed_${i})`,
      type: typeof n.extras?.type === 'string' ? n.extras.type : null,
      extrasKeys: n.extras ? Object.keys(n.extras) : [],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const byType = new Map<string, number>();
  for (const n of named) {
    const key = n.type ?? '(no type)';
    byType.set(key, (byType.get(key) ?? 0) + 1);
  }

  const interesting = named.filter(
    (n) =>
      n.name.startsWith('Stand_') ||
      n.name.startsWith('Runway_') ||
      n.name.startsWith('Aerobridge_') ||
      n.name.startsWith('Apron_') ||
      n.name.startsWith('Terminal_') ||
      n.name.includes('_LOD_Far') ||
      n.name.includes('Taxi_Routes') ||
      n.type === 'stand' ||
      n.type === 'runway' ||
      n.type === 'zone' ||
      n.type === 'poi',
  );

  console.log(`GLB: ${resolved}`);
  console.log(`Size: ${(stat.size / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Nodes: ${nodes.length}`);
  console.log(`Meshes: ${gltf.meshes?.length ?? 0}`);
  console.log(`Materials: ${gltf.materials?.length ?? 0}`);
  console.log('\nCounts by extras.type:');
  for (const [k, v] of [...byType.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${k}: ${v}`);
  }

  console.log(`\nInteresting nodes (${interesting.length}):`);
  for (const n of interesting.slice(0, 200)) {
    console.log(`  [${n.index}] ${n.name}${n.type ? `  type=${n.type}` : ''}`);
  }
  if (interesting.length > 200) {
    console.log(`  … +${interesting.length - 200} more`);
  }

  const outPath = path.resolve('docs/glb-node-names.txt');
  fs.writeFileSync(outPath, named.map((n) => n.name).join('\n') + '\n', 'utf8');
  console.log(`\nWrote full name list → ${outPath}`);
}

main();
