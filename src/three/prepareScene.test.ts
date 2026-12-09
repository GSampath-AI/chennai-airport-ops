import { Group, Mesh, BoxGeometry, MeshBasicMaterial, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { prepareScene, terminalKeyFromObject } from './prepareScene';

function named(name: string, type?: string): Object3D {
  const g = new Group();
  g.name = name;
  if (type) g.userData = { type, terminal: name.startsWith('T1') ? 'T1' : undefined };
  g.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial()));
  return g;
}

describe('prepareScene', () => {
  it('hides heavy and medium detail by default and freezes matrices', () => {
    const root = new Group();
    root.name = 'Chennai_Airport';
    root.add(named('T1_L0_Arrival', 'floor'));
    root.add(named('T1_LOD_Far', 'lod'));
    root.add(named('T1_L0_Arrival_Zones'));
    root.add(named('T1_L0_Arrival_Columns'));
    const furniture = named('T1_L0_Arrival_Furniture_Fixtures');
    root.add(furniture);

    const meta = prepareScene(root);

    expect(meta.floors).toHaveLength(1);
    expect(meta.lodFar).toHaveLength(1);
    expect(meta.heavyDetail.some((o) => o.name.endsWith('_Zones'))).toBe(true);
    expect(meta.mediumDetail.some((o) => o.name.endsWith('_Columns'))).toBe(true);
    expect(meta.heavyDetail.every((o) => o.visible === false)).toBe(true);
    expect(meta.mediumDetail.every((o) => o.visible === false)).toBe(true);
    expect(furniture.visible).toBe(false);
    expect(root.matrixAutoUpdate).toBe(false);
  });

  it('terminalKeyFromObject reads T1/T2/T4 prefixes', () => {
    expect(terminalKeyFromObject(named('T2_L2_Departure_Walls'))).toBe('T2');
    expect(terminalKeyFromObject(named('Terminal_4'))).toBe('T4');
  });
});
