import type { Alert, Equipment } from '@/core/schemas';

export type FocusPreset =
  | 'tower'
  | 'rwy_07_25'
  | 'rwy_12_30'
  | 'terminals'
  | 'apron'
  | 'cargo';

export type AlertModule =
  | 'scene3d'
  | 'flights'
  | 'terminal'
  | 'queues'
  | 'baggage'
  | 'resources'
  | 'weather'
  | 'alerts';

export interface AlertFocus {
  /** Camera preset used for the jump. */
  presetId: FocusPreset;
  /** Optional scene object to highlight after the jump. */
  objectName: string | null;
  /** When set, existing flight selection flies the camera to the aircraft. */
  flightId: string | null;
  relatedModule: AlertModule;
}

function presetForRef(ref: string | null): FocusPreset | null {
  if (!ref) return null;
  const r = ref.toLowerCase();
  if (r.includes('12_30') || r.includes('12/30')) return 'rwy_12_30';
  if (r.includes('07_25') || r.includes('07/25') || r.includes('runway_07')) return 'rwy_07_25';
  if (r.includes('cargo')) return 'cargo';
  if (r.includes('apron') || r.startsWith('stand_')) return 'apron';
  if (r.startsWith('t1') || r.startsWith('t2') || r.startsWith('t4') || r.includes('terminal')) {
    return 'terminals';
  }
  return null;
}

/** Map an alert to a camera preset and the module that should open with it. */
export function focusForAlert(alert: Alert, equipment: Equipment[]): AlertFocus {
  const eq =
    equipment.find((e) => e.id === alert.locationRef || e.modelName === alert.locationRef) ??
    null;

  let presetId: FocusPreset = presetForRef(alert.locationRef) ?? presetForRef(eq?.terminal ?? null) ?? 'terminals';
  let objectName: string | null = eq?.modelName ?? null;
  let flightId: string | null = null;
  let relatedModule: AlertModule = 'scene3d';

  switch (alert.type) {
    case 'equipment_down':
      relatedModule = 'resources';
      presetId = eq?.terminal ? 'terminals' : presetId;
      objectName = eq?.modelName ?? objectName;
      break;
    case 'overcrowding':
      relatedModule = 'terminal';
      objectName = alert.locationRef;
      presetId = 'terminals';
      break;
    case 'long_queue':
      relatedModule = 'queues';
      presetId = 'terminals';
      break;
    case 'baggage_jam':
      relatedModule = 'baggage';
      presetId = 'terminals';
      objectName = alert.locationRef;
      break;
    case 'flight_delay':
    case 'gate_conflict':
      relatedModule = 'flights';
      flightId = alert.locationRef;
      presetId = 'apron';
      break;
    case 'runway_incursion_risk':
      relatedModule = 'scene3d';
      presetId = presetForRef(alert.locationRef) ?? 'rwy_07_25';
      objectName = alert.locationRef;
      break;
    case 'weather':
      relatedModule = 'weather';
      presetId = presetForRef(alert.locationRef) ?? 'rwy_07_25';
      objectName = alert.locationRef;
      break;
    default:
      break;
  }

  return { presetId, objectName, flightId, relatedModule };
}
