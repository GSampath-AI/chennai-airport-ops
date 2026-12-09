import type { Object3D } from 'three';
import type { PickedObjectInfo } from './types';

const PICKABLE_TYPES = new Set([
  'terminal',
  'floor',
  'zone',
  'poi',
  'asset',
  'aerobridge',
  'stand',
  'stand_leadin',
  'taxiway',
  'taxi_route',
  'runway',
  'apron',
  'part',
]);

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

/** Walk up from the hit mesh to the first ancestor with a meaningful `userData.type`. */
export function findPickable(object: Object3D | null): PickedObjectInfo | null {
  let current: Object3D | null = object;
  while (current) {
    const data = asRecord(current.userData);
    const type = typeof data.type === 'string' ? data.type : null;
    if (type && PICKABLE_TYPES.has(type)) {
      return {
        name: current.name || type,
        type,
        userData: data,
      };
    }
    // Named stands / runways even if extras missing
    if (
      current.name &&
      (current.name.startsWith('Stand_') ||
        current.name.startsWith('Runway_') ||
        current.name.startsWith('Aerobridge_') ||
        current.name.startsWith('Apron_') ||
        current.name.startsWith('GATE_') ||
        /_POI_/.test(current.name) ||
        /_Z\d{3}/.test(current.name))
    ) {
      return {
        name: current.name,
        type,
        userData: data,
      };
    }
    current = current.parent;
  }
  return null;
}
