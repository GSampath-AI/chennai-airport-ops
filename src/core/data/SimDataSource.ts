import type { SeedBundle } from '@/core/schemas';
import { buildDefaultLayout } from '@/core/sim/layout';
import { buildTaxiGraph, placeVehiclesOnApron } from '@/core/sim/taxiGraph';
import type { MainToWorker, WorkerToMain } from '@/core/sim/messages';
import type { AircraftMotion, SimSnapshot } from '@/core/sim/types';
import type { DataSource, DataTopic, Unsubscribe } from './DataSource';

type Listener = (payload: unknown) => void;

/**
 * Drives the simulation Web Worker and fans out topic payloads to the UI.
 */
export class SimDataSource implements DataSource {
  private readonly listeners = new Map<DataTopic, Set<Listener>>();
  private worker: Worker | null = null;
  private seed: SeedBundle | null = null;
  private snapshot: SimSnapshot | null = null;
  private speed = 1;
  private playing = false;
  private simTime = new Date();
  private onSimTime?: (t: Date) => void;
  private onAircraftMotion?: (aircraft: AircraftMotion[]) => void;

  setHooks(hooks: {
    onSimTime?: (t: Date) => void;
    onAircraftMotion?: (aircraft: AircraftMotion[]) => void;
  }): void {
    this.onSimTime = hooks.onSimTime;
    this.onAircraftMotion = hooks.onAircraftMotion;
  }

  loadSeed(seed: SeedBundle): void {
    this.seed = seed;
    this.simTime = new Date(`${seed.meta.simDay}T06:00:00+05:30`);
    this.ensureWorker();
    const standIds = seed.stands.map((s) => s.id);
    const layout = buildDefaultLayout(standIds);
    // Prefer seed centroids when present
    for (const s of seed.stands) {
      if (s.centroid) layout.stands[s.id] = s.centroid;
    }
    const graph = seed.taxiGraph ? buildTaxiGraph(seed.taxiGraph) : null;
    if (graph) {
      for (const [id, p] of Object.entries(graph.parking)) layout.stands[id] = p;
      this.seed = {
        ...seed,
        vehicles: placeVehiclesOnApron(seed.vehicles, graph),
      };
    }
    this.post({
      type: 'init',
      payload: {
        taxiGraph: seed.taxiGraph ?? null,
        seed: {
          meta: { simDay: seed.meta.simDay, randomSeed: seed.meta.randomSeed },
          flights: seed.flights,
          stands: seed.stands.map((s) => ({ id: s.id, terminal: s.terminal })),
          runways: seed.runways.map((r) => ({ id: r.id, modelName: r.modelName })),
          zones: seed.zones,
          queuePoints: seed.queuePoints,
          bags: seed.bags,
          belts: seed.belts,
          equipment: seed.equipment,
          weather: seed.weather,
          alerts: seed.alerts,
        },
        layout,
        startMs: this.simTime.getTime(),
      },
    });
  }

  start(): void {
    this.ensureWorker();
    this.post({ type: 'start' });
    this.post({ type: 'setSpeed', speed: this.speed });
    this.post({ type: 'setPlaying', playing: this.playing });
    if (this.seed && !this.snapshot) {
      this.emitStaticTopics();
    }
  }

  stop(): void {
    this.post({ type: 'stop' });
    this.worker?.terminate();
    this.worker = null;
  }

  setSpeed(x: number): void {
    this.speed = x;
    this.post({ type: 'setSpeed', speed: x });
  }

  setPlaying(playing: boolean): void {
    this.playing = playing;
    this.post({ type: 'setPlaying', playing });
  }

  seek(time: Date): void {
    this.simTime = time;
    this.post({ type: 'seek', simTimeMs: time.getTime() });
  }

  getSpeed(): number {
    return this.speed;
  }

  getSimTime(): Date {
    return this.simTime;
  }

  getSnapshot(): SimSnapshot | null {
    return this.snapshot;
  }

  subscribe(topic: DataTopic, cb: Listener): Unsubscribe {
    let set = this.listeners.get(topic);
    if (!set) {
      set = new Set();
      this.listeners.set(topic, set);
    }
    set.add(cb);
    if (topic === 'flights' && this.snapshot) cb(this.snapshot.flights);
    else if (topic === 'aircraft' && this.seed) cb(this.seed.aircraft);
    else if (this.seed) cb(this.staticPayload(topic));
    return () => {
      set?.delete(cb);
    };
  }

  private ensureWorker(): void {
    if (this.worker) return;
    this.worker = new Worker(new URL('../sim/simWorker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker.onmessage = (ev: MessageEvent<WorkerToMain>) => {
      const msg = ev.data;
      if (msg.type === 'snapshot') {
        this.applySnapshot(msg.snapshot);
      } else if (msg.type === 'error') {
        console.error('[simWorker]', msg.message);
      }
    };
  }

  private post(msg: MainToWorker): void {
    this.worker?.postMessage(msg);
  }

  private applySnapshot(snapshot: SimSnapshot): void {
    this.snapshot = snapshot;
    this.simTime = new Date(snapshot.simTimeMs);
    this.onSimTime?.(this.simTime);
    this.onAircraftMotion?.(snapshot.aircraft);
    this.emit('flights', snapshot.flights);
    this.emit('zones', {
      zones: this.seed?.zones ?? [],
      occupancy: snapshot.zoneOccupancy,
      history: snapshot.crowdHistory,
    });
    this.emit('queues', snapshot.queueLive);
    this.emit('bags', {
      bags: snapshot.bags,
      belts: snapshot.belts,
      bhs: snapshot.bhs,
      kpis: snapshot.baggageKpis,
    });
    this.emit('alerts', snapshot.alerts);
    this.emit('weather', {
      series: this.seed?.weather ?? [],
      now: snapshot.weatherNow,
    });
    // keep static aircraft fleet list on 'aircraft' topic; motion is via hook/store
    if (this.seed) this.emit('aircraft', this.seed.aircraft);
  }

  private emitStaticTopics(): void {
    if (!this.seed) return;
    const topics: DataTopic[] = [
      'zones',
      'queues',
      'bags',
      'resources',
      'alerts',
      'weather',
      'aircraft',
    ];
    for (const topic of topics) {
      this.emit(topic, this.staticPayload(topic));
    }
  }

  private emit(topic: DataTopic, payload: unknown): void {
    const set = this.listeners.get(topic);
    if (!set) return;
    for (const cb of set) cb(payload);
  }

  private staticPayload(topic: DataTopic): unknown {
    if (!this.seed) return null;
    switch (topic) {
      case 'flights':
        return this.snapshot?.flights ?? this.seed.flights;
      case 'aircraft':
        return this.seed.aircraft;
      case 'zones':
        return {
          zones: this.seed.zones,
          occupancy: this.snapshot?.zoneOccupancy ?? [],
          history: this.snapshot?.crowdHistory ?? [],
        };
      case 'queues':
        return this.snapshot?.queueLive ?? [];
      case 'bags':
        return {
          bags: this.snapshot?.bags ?? this.seed.bags,
          belts: this.snapshot?.belts ?? this.seed.belts,
          bhs: this.snapshot?.bhs ?? [],
          kpis: this.snapshot?.baggageKpis ?? null,
        };
      case 'resources':
        return {
          staff: this.seed.staff,
          vehicles: this.seed.vehicles,
          equipment: this.seed.equipment,
        };
      case 'alerts':
        return this.snapshot?.alerts ?? this.seed.alerts;
      case 'weather':
        return {
          series: this.seed.weather,
          now: this.snapshot?.weatherNow ?? null,
        };
      default: {
        const _exhaustive: never = topic;
        return _exhaustive;
      }
    }
  }
}
