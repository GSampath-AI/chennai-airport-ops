import type { CameraPreset, CameraPresetId } from './types';

/**
 * Presets on the extracted airfield: runway 07/25 sits near z −590,
 * the terminal apron taxilane near z −220, cargo stands near x 1850.
 */
export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  tower: {
    id: 'tower',
    label: 'Tower',
    position: [180, 260, 280],
    target: [400, 0, -450],
  },
  rwy_07_25: {
    id: 'rwy_07_25',
    label: 'RWY 07/25',
    position: [840, 900, 350],
    target: [840, 0, -590],
  },
  rwy_12_30: {
    id: 'rwy_12_30',
    label: 'RWY 12/30',
    position: [1700, 1100, -900],
    target: [1150, 0, -1800],
  },
  terminals: {
    id: 'terminals',
    label: 'Terminals',
    position: [40, 420, 520],
    target: [40, 10, -40],
  },
  apron: {
    id: 'apron',
    label: 'Apron',
    position: [200, 260, 80],
    target: [200, 0, -230],
  },
  cargo: {
    id: 'cargo',
    label: 'Cargo',
    position: [1860, 280, 40],
    target: [1860, 0, -370],
  },
};

export const CAMERA_PRESET_LIST = Object.values(CAMERA_PRESETS);

export const DEFAULT_CAMERA = {
  position: [-900, 1300, 1500] as [number, number, number],
  target: [300, 0, -250] as [number, number, number],
  fov: 40,
  near: 10,
  far: 30000,
};
