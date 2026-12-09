/// <reference lib="webworker" />
import { SimEngine } from './engine';
import type { MainToWorker, WorkerToMain } from './messages';

const engine = new SimEngine();
let playing = false;
let speed = 1;
let timer: ReturnType<typeof setInterval> | null = null;
let lastEmit = 0;

const WALL_INTERVAL_MS = 100;
const UI_EMIT_MS = 100; // ≤ 10 Hz to UI

function post(msg: WorkerToMain): void {
  self.postMessage(msg);
}

function emitSnapshot(force = false): void {
  const now = performance.now();
  if (!force && now - lastEmit < UI_EMIT_MS) return;
  lastEmit = now;
  post({ type: 'snapshot', snapshot: engine.snapshot() });
}

function clearTimer(): void {
  if (timer != null) {
    clearInterval(timer);
    timer = null;
  }
}

function ensureTimer(): void {
  if (timer != null) return;
  let lastWall = performance.now();
  timer = setInterval(() => {
    const wallNow = performance.now();
    const wallDt = wallNow - lastWall;
    lastWall = wallNow;
    if (playing && speed > 0) {
      engine.tick(wallDt * speed);
    }
    emitSnapshot();
  }, WALL_INTERVAL_MS);
}

self.onmessage = (ev: MessageEvent<MainToWorker>) => {
  const msg = ev.data;
  try {
    switch (msg.type) {
      case 'init':
        engine.init(msg.payload);
        emitSnapshot(true);
        post({ type: 'ready' });
        break;
      case 'start':
        ensureTimer();
        emitSnapshot(true);
        break;
      case 'stop':
        playing = false;
        clearTimer();
        break;
      case 'setPlaying':
        playing = msg.playing;
        ensureTimer();
        emitSnapshot(true);
        break;
      case 'setSpeed':
        speed = msg.speed;
        emitSnapshot(true);
        break;
      case 'seek':
        engine.seek(msg.simTimeMs);
        emitSnapshot(true);
        break;
      default:
        break;
    }
  } catch (e: unknown) {
    post({
      type: 'error',
      message: e instanceof Error ? e.message : 'Worker error',
    });
  }
};
