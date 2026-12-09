import type { Object3D, Mesh, Material } from 'three';
import { Color } from 'three';

/** Always off — heavy interiors that ops view does not need. */
const ALWAYS_HIDE = ['_Furniture_Fixtures', '_Baggage_System', '_Roof'];

/**
 * Thousands of small meshes (zones / POIs / assets / fittings).
 * Shown only when a terminal is focused or graphics allow it up close.
 */
const HEAVY_SUFFIXES = [
  '_Zones',
  '_POIs',
  '_Assets',
  '_Railings',
  '_Stairs_Escalators_Lifts',
];

/** Mid-cost building parts — off on Low / far views. */
const MEDIUM_SUFFIXES = ['_Columns', '_Doors', '_Glazing'];

export interface PreparedSceneMeta {
  floors: Object3D[];
  lodFar: Object3D[];
  pickables: Object3D[];
  heavyDetail: Object3D[];
  mediumDetail: Object3D[];
}

function endsWithAny(name: string, suffixes: string[]): boolean {
  return suffixes.some((s) => name.endsWith(s));
}

function fixTransparentMaterial(mat: Material): void {
  if ('transparent' in mat && mat.transparent) {
    mat.depthWrite = false;
  }
}

function freezeStatic(obj: Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

/** Hide heavy detail parts; collect floors / LOD / detail tiers; freeze static matrices. */
export function prepareScene(root: Object3D): PreparedSceneMeta {
  const floors: Object3D[] = [];
  const lodFar: Object3D[] = [];
  const pickables: Object3D[] = [];
  const heavyDetail: Object3D[] = [];
  const mediumDetail: Object3D[] = [];

  root.traverse((obj) => {
    if (endsWithAny(obj.name, ALWAYS_HIDE)) {
      obj.visible = false;
    }

    if (endsWithAny(obj.name, HEAVY_SUFFIXES)) {
      heavyDetail.push(obj);
      obj.visible = false;
    } else if (endsWithAny(obj.name, MEDIUM_SUFFIXES)) {
      mediumDetail.push(obj);
      obj.visible = false;
    }

    const type = obj.userData?.type as string | undefined;
    if (type === 'floor') floors.push(obj);
    if (type === 'lod' || obj.name.includes('_LOD_Far')) lodFar.push(obj);
    if (
      type === 'stand' ||
      type === 'zone' ||
      type === 'poi' ||
      type === 'aerobridge' ||
      type === 'runway' ||
      type === 'apron' ||
      type === 'asset'
    ) {
      pickables.push(obj);
    }

    const mesh = obj as Mesh;
    if (mesh.isMesh && mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) fixTransparentMaterial(mat);
    }
  });

  for (const lod of lodFar) {
    lod.visible = false;
  }

  // Freeze after visibility so world matrices match the final tree.
  root.traverse((obj) => freezeStatic(obj));
  root.updateMatrixWorld(true);

  return { floors, lodFar, pickables, heavyDetail, mediumDetail };
}

export function ensureUniqueMaterials(mesh: Mesh): void {
  if (mesh.userData._clonedForHighlight) return;
  if (!mesh.material) return;
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map((m) => m.clone());
  } else {
    mesh.material = mesh.material.clone();
  }
  mesh.userData._clonedForHighlight = true;
}

export function setEmissiveHighlight(mesh: Mesh, active: boolean, colorHex = 0x3d8bfd): void {
  ensureUniqueMaterials(mesh);
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const mat of mats) {
    if (!mat) continue;
    const m = mat as Material & {
      emissive?: Color;
      emissiveIntensity?: number;
      color?: Color;
    };
    if (m.emissive && typeof m.emissive.setHex === 'function') {
      if (m.userData._baseEmissive == null) {
        m.userData._baseEmissive = m.emissive.getHex();
        m.userData._baseEmissiveIntensity = m.emissiveIntensity ?? 0;
      }
      m.emissive.setHex(active ? colorHex : (m.userData._baseEmissive as number));
      m.emissiveIntensity = active ? 0.55 : (m.userData._baseEmissiveIntensity as number);
    } else if (m.color && typeof m.color.offsetHSL === 'function') {
      if (m.userData._baseColor == null) {
        m.userData._baseColor = m.color.getHex();
      }
      m.color.setHex(active ? colorHex : (m.userData._baseColor as number));
    }
  }
}

export function terminalKeyFromObject(obj: Object3D): string | null {
  const t = obj.userData?.terminal;
  if (typeof t === 'string') {
    if (t === '1' || t === 'T1') return 'T1';
    if (t === '2' || t === 'T2') return 'T2';
    if (t === '4' || t === 'T4') return 'T4';
  }
  const n = obj.name;
  if (n.startsWith('T1') || n.includes('Terminal_1')) return 'T1';
  if (n.startsWith('T2') || n.includes('Terminal_2')) return 'T2';
  if (n.startsWith('T4') || n.includes('Terminal_4')) return 'T4';
  return null;
}
