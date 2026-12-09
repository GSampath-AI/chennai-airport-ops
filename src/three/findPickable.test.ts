import { describe, expect, it } from 'vitest';
import { Object3D } from 'three';
import { findPickable } from './findPickable';

describe('findPickable', () => {
  it('walks up to the first ancestor with userData.type', () => {
    const stand = new Object3D();
    stand.name = 'Stand_T1_Bay_19';
    stand.userData = { type: 'stand', bay: '19', terminal: 'T1' };

    const child = new Object3D();
    child.name = 'mesh_part';
    stand.add(child);

    const hit = new Object3D();
    hit.name = 'triangle';
    child.add(hit);

    const picked = findPickable(hit);
    expect(picked?.name).toBe('Stand_T1_Bay_19');
    expect(picked?.type).toBe('stand');
  });

  it('falls back to Stand_* name without type', () => {
    const stand = new Object3D();
    stand.name = 'Stand_Est_01';
    const mesh = new Object3D();
    stand.add(mesh);
    expect(findPickable(mesh)?.name).toBe('Stand_Est_01');
  });

  it('returns null when nothing meaningful is found', () => {
    const orphan = new Object3D();
    orphan.name = 'random_mesh';
    expect(findPickable(orphan)).toBeNull();
  });
});
