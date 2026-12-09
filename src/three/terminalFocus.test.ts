import { describe, expect, it } from 'vitest';
import { BoxGeometry, Mesh, MeshBasicMaterial, Object3D } from 'three';
import {
  buildZoneBands,
  isTerminalCrowdPick,
  resolveSceneHit,
  terminalCodeFromObject,
} from './terminalFocus';

function named(name: string, type?: string): Object3D {
  const obj = new Object3D();
  obj.name = name;
  if (type) obj.userData = { type };
  return obj;
}

describe('terminalCodeFromObject', () => {
  it('reads a terminal floor and ignores stands', () => {
    const floor = named('T2_L2_Departure_Floor_Slab', 'floor');
    const mesh = named('triangle');
    floor.add(mesh);
    expect(terminalCodeFromObject(mesh)).toBe('T2');

    const stand = named('Stand_T1_Bay_19', 'stand');
    const standMesh = named('pad');
    stand.add(standMesh);
    expect(terminalCodeFromObject(standMesh)).toBeNull();
  });
});

describe('isTerminalCrowdPick', () => {
  it('opens the crowd card for the building, not a shop or a stand', () => {
    expect(isTerminalCrowdPick('T1_L0_Arrival_Facade', 'part', 'T1')).toBe(true);
    expect(isTerminalCrowdPick('Terminal_4', 'terminal', 'T4')).toBe(true);
    expect(isTerminalCrowdPick('T2_L0_Arrival_POI_Shop_Retail', 'poi', 'T2')).toBe(false);
    expect(isTerminalCrowdPick('Stand_T1_Bay_19', 'stand', null)).toBe(false);
  });
});

describe('resolveSceneHit', () => {
  it('lets an aircraft in front keep the click, and skips crowd slabs', () => {
    const root = named('Airport');
    const wall = named('T1_L2_Departure_Facade');
    root.add(wall);

    const aircraft = named('aircraft');
    expect(resolveSceneHit([{ object: aircraft }, { object: wall }], root)).toEqual({
      type: 'blocked',
    });

    const slab = named('slab');
    slab.userData = { crowdOverlay: true };
    expect(resolveSceneHit([{ object: slab }, { object: wall }], root)).toEqual({
      type: 'model',
      object: wall,
    });

    const beacon = named('ring');
    beacon.userData = { terminalBeacon: 'T4' };
    expect(resolveSceneHit([{ object: beacon }, { object: wall }], root)).toEqual({
      type: 'beacon',
      code: 'T4',
    });
  });
});

describe('buildZoneBands', () => {
  it('places one coloured slab per monitored zone on that floor', () => {
    const root = new Object3D();
    for (let i = 1; i <= 4; i++) {
      const group = new Object3D();
      group.name = `T1_L2_Departure_Z00${i}`;
      group.position.set(i * 20, 4, 0);
      group.add(new Mesh(new BoxGeometry(10, 1, 8), new MeshBasicMaterial()));
      root.add(group);
    }

    const bands = buildZoneBands(root, [
      { zoneId: 'check', floor: 'T1_L2_Departure', terminal: 'T1' },
      { zoneId: 'security', floor: 'T1_L2_Departure', terminal: 'T1' },
    ]);

    expect(bands.map((b) => b.zoneId)).toEqual(['check', 'security']);
    expect(bands[0]!.position[0]).toBeLessThan(bands[1]!.position[0]);
    expect(bands[0]!.terminal).toBe('T1');
  });
});
