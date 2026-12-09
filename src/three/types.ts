export type ModelObjectType =
  | 'terminal'
  | 'floor'
  | 'part'
  | 'zone'
  | 'poi'
  | 'asset'
  | 'aerobridge'
  | 'stand'
  | 'stand_leadin'
  | 'taxiway'
  | 'taxi_route'
  | 'runway'
  | 'apron'
  | 'lod'
  | 'group'
  | string;

export interface PickedObjectInfo {
  name: string;
  type: ModelObjectType | null;
  userData: Record<string, unknown>;
}

export type CameraPresetId =
  | 'tower'
  | 'rwy_07_25'
  | 'rwy_12_30'
  | 'terminals'
  | 'apron'
  | 'cargo';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}
