import type { Object3D } from 'three';
import { Box3, Vector3 } from 'three';
import { terminalCodeFromModelName, type TerminalCode } from '@/core/data/modelIds';

export { terminalTitle } from '@/core/data/modelIds';

/** Floor-slab centres measured from the GLB. */
export const TERMINAL_CENTROIDS: Record<TerminalCode, [number, number, number]> = {
  T1: [387, 8, -10],
  T2: [-23, 8, 13],
  T4: [-395, 8, 1],
};

const AIRPORT_SIDE = /^(Stand_|Aerobridge_|Runway_|Apron_|Taxi)/;

/** Terminal that owns this object, ignoring stands, bridges, and runways. */
export function terminalCodeFromObject(object: Object3D | null): TerminalCode | null {
  let current: Object3D | null = object;
  while (current) {
    const name = current.name;
    const type = typeof current.userData?.type === 'string' ? current.userData.type : null;
    if (
      AIRPORT_SIDE.test(name) ||
      type === 'stand' ||
      type === 'stand_leadin' ||
      type === 'aerobridge' ||
      type === 'runway' ||
      type === 'apron' ||
      type === 'taxiway' ||
      type === 'taxi_route'
    ) {
      return null;
    }
    const code = terminalCodeFromModelName(name);
    if (code) return code;
    current = current.parent;
  }
  return null;
}

const CROWD_TYPES = new Set(['terminal', 'floor', 'zone', 'part', 'group', 'lod']);

/** True when the click should open the terminal crowd card rather than object details. */
export function isTerminalCrowdPick(
  name: string,
  type: string | null,
  terminal: TerminalCode | null,
): boolean {
  if (!terminal) return false;
  if (type && CROWD_TYPES.has(type)) return true;
  if (name.startsWith('Terminal_')) return true;
  if (/^T[124]_/.test(name) && type !== 'poi' && type !== 'asset') return true;
  return false;
}

function readBeacon(object: Object3D): TerminalCode | null {
  let current: Object3D | null = object;
  while (current) {
    const code = current.userData?.terminalBeacon;
    if (code === 'T1' || code === 'T2' || code === 'T4') return code;
    current = current.parent;
  }
  return null;
}

function isOverlay(object: Object3D): boolean {
  let current: Object3D | null = object;
  while (current) {
    if (current.userData?.crowdOverlay === true) return true;
    current = current.parent;
  }
  return false;
}

function isUnder(object: Object3D, root: Object3D): boolean {
  let current: Object3D | null = object;
  while (current) {
    if (current === root) return true;
    current = current.parent;
  }
  return false;
}

export type SceneHit =
  | { type: 'empty' }
  | { type: 'blocked' }
  | { type: 'beacon'; code: TerminalCode }
  | { type: 'model'; object: Object3D };

/**
 * First meaningful hit. Aircraft and vehicles in front of the model block the pick
 * so a terminal card does not steal a flight click. Crowd slabs are skipped.
 */
export function resolveSceneHit(hits: Array<{ object: Object3D }>, root: Object3D): SceneHit {
  if (hits.length === 0) return { type: 'empty' };
  for (const hit of hits) {
    const beacon = readBeacon(hit.object);
    if (beacon) return { type: 'beacon', code: beacon };
    if (isOverlay(hit.object)) continue;
    if (isUnder(hit.object, root)) return { type: 'model', object: hit.object };
    return { type: 'blocked' };
  }
  return { type: 'empty' };
}

const ZONE_MESH = /^(T[124]_.+)_Z(\d+)$/;

export interface ZoneBandInput {
  zoneId: string;
  floor: string;
  terminal: TerminalCode;
}

export interface ZoneBand {
  zoneId: string;
  terminal: TerminalCode;
  position: [number, number, number];
  size: [number, number, number];
  /** Zone meshes on this floor section, so the model itself can take the colour. */
  objects: Object3D[];
}

/**
 * Lay the monitored zones along each terminal's real footprint, one non-overlapping
 * section per zone, sitting just above the roof so the colour reads from the air.
 */
export function buildZoneBands(root: Object3D, zones: ZoneBandInput[]): ZoneBand[] {
  const meshes: Object3D[] = [];
  const roofY = new Map<TerminalCode, number>();
  const box = new Box3();
  root.traverse((obj) => {
    if (ZONE_MESH.test(obj.name)) meshes.push(obj);
    const code = terminalCodeFromModelName(obj.name);
    if (code && obj.name === `Terminal_${code.slice(1)}`) {
      box.setFromObject(obj);
      if (!box.isEmpty()) roofY.set(code, box.max.y);
    }
  });

  const byTerminal = new Map<TerminalCode, ZoneBandInput[]>();
  for (const zone of zones) {
    const list = byTerminal.get(zone.terminal) ?? [];
    list.push(zone);
    byTerminal.set(zone.terminal, list);
  }

  const bands: ZoneBand[] = [];
  const size = new Vector3();
  const center = new Vector3();
  const itemBox = new Box3();
  const itemCenter = new Vector3();

  for (const [terminal, zoneList] of byTerminal) {
    const objects = meshes.filter((obj) => obj.name.startsWith(`${terminal}_`));
    if (!objects.length || zoneList.length === 0) continue;
    box.makeEmpty();
    for (const obj of objects) box.expandByObject(obj);
    if (box.isEmpty()) continue;
    box.getSize(size);
    box.getCenter(center);
    const alongX = size.x >= size.z;
    const start = alongX ? box.min.x : box.min.z;
    const length = Math.max(alongX ? size.x : size.z, zoneList.length);
    const slice = length / zoneList.length;
    const roof = (roofY.get(terminal) ?? box.max.y) + 1.6;
    const cross = Math.max((alongX ? size.z : size.x) * 0.92, 12);

    zoneList.forEach((zone, index) => {
      const a = start + index * slice;
      const b = index === zoneList.length - 1 ? start + length : a + slice;
      const chunk = objects.filter((obj) => {
        itemBox.setFromObject(obj);
        if (itemBox.isEmpty()) return false;
        itemBox.getCenter(itemCenter);
        const p = alongX ? itemCenter.x : itemCenter.z;
        return index === zoneList.length - 1 ? p >= a && p <= b + 0.01 : p >= a && p < b;
      });
      const mid = (a + b) / 2;
      const span = Math.max(b - a - 2, 8);
      bands.push({
        zoneId: zone.zoneId,
        terminal,
        position: alongX ? [mid, roof, center.z] : [center.x, roof, mid],
        size: alongX ? [span, 2.2, cross] : [cross, 2.2, span],
        objects: chunk,
      });
    });
  }

  return bands;
}
