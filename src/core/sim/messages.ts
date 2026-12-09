import type { SimInitPayload, SimSnapshot } from './types';

export type MainToWorker =
  | { type: 'init'; payload: SimInitPayload }
  | { type: 'start' }
  | { type: 'stop' }
  | { type: 'setPlaying'; playing: boolean }
  | { type: 'setSpeed'; speed: number }
  | { type: 'seek'; simTimeMs: number };

export type WorkerToMain =
  | { type: 'ready' }
  | { type: 'snapshot'; snapshot: SimSnapshot }
  | { type: 'error'; message: string };
