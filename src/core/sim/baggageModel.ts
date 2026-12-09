import type { Bag, BagHistoryEntry, BagStatus, Belt, Flight } from '@/core/schemas';
import { PHASE_MS, scheduledArrivalMs, scheduledDepartureMs } from './flightLifecycle';

export interface BagLive {
  id: string;
  tag: string;
  flightId: string;
  flightNo: string;
  direction: 'arrival' | 'departure';
  status: BagStatus;
  beltId: string | null;
  history: BagHistoryEntry[];
  special: 'Mishandled' | 'Rush' | 'Hold' | null;
}

export interface BeltLive {
  id: string;
  label: string;
  terminal: 'T1' | 'T2' | 'T4';
  poiRef: string | null;
  currentFlightId: string | null;
  currentFlightNo: string | null;
  firstBagMs: number | null;
  lastBagMs: number | null;
  bagsOnBelt: number;
  bagsRemaining: number;
  bagsTotal: number;
  bagsCollected: number;
}

export interface BhsStage {
  status: BagStatus;
  count: number;
  /** Approximate bags transitioning into this stage per sim-minute (nearby window). */
  throughputPerMin: number;
}

export interface BaggageKpis {
  firstBagAvgMin: number | null;
  lastBagAvgMin: number | null;
  mishandledPer1000: number;
  bagsProcessed: number;
  bagsOnBelt: number;
  mishandledCount: number;
  totalBags: number;
}

export interface BaggageState {
  bags: BagLive[];
  belts: BeltLive[];
  bhs: BhsStage[];
  kpis: BaggageKpis;
}

const DEPARTURE_OFFSETS_MS: Array<{ status: BagStatus; offsetFromStdMs: number }> = [
  { status: 'CheckedIn', offsetFromStdMs: -180 * 60_000 },
  { status: 'Screening', offsetFromStdMs: -120 * 60_000 },
  { status: 'Sorting', offsetFromStdMs: -90 * 60_000 },
  { status: 'Loaded', offsetFromStdMs: -40 * 60_000 },
];

/** Stable 0..1 hash from string. */
export function bagHash01(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

export function assignBeltId(
  flightId: string,
  terminal: Flight['terminal'],
  belts: Belt[],
): string | null {
  const pool = belts.filter((b) => b.terminal === terminal);
  if (pool.length === 0) return null;
  const idx = Math.floor(bagHash01(flightId) * pool.length) % pool.length;
  return pool[idx]!.id;
}

function specialFromSeed(bag: Bag): BagLive['special'] {
  if (bag.status === 'Mishandled' || bag.status === 'Rush' || bag.status === 'Hold') {
    return bag.status;
  }
  // Deterministic sparse mishandles even if seed status was normal
  const h = bagHash01(bag.id);
  if (h < 0.012) return 'Mishandled';
  if (h > 0.97 && h < 0.985) return 'Rush';
  if (h > 0.985) return 'Hold';
  return null;
}

function iso(ms: number): string {
  return new Date(ms).toISOString();
}

function pushHist(
  history: BagHistoryEntry[],
  status: BagStatus,
  atMs: number,
  note?: string,
): void {
  const last = history[history.length - 1];
  if (last && last.status === status) return;
  history.push(note ? { status, at: iso(atMs), note } : { status, at: iso(atMs) });
}

interface PlannedTimeline {
  events: Array<{ status: BagStatus; atMs: number; note?: string; beltId?: string | null }>;
  beltId: string | null;
  gateMs: number | null;
  firstBagMs: number | null;
  lastBagMs: number | null;
  unloadStartMs: number | null;
}

function planDeparture(bag: Bag, flight: Flight, bagIndex: number, bagsOnFlight: number): PlannedTimeline {
  const std = scheduledDepartureMs(flight);
  if (std == null) {
    return {
      events: [{ status: 'CheckedIn', atMs: 0, note: 'No schedule' }],
      beltId: null,
      gateMs: null,
      firstBagMs: null,
      lastBagMs: null,
      unloadStartMs: null,
    };
  }
  const jitter = Math.floor(bagHash01(bag.id) * 8 * 60_000);
  const events: PlannedTimeline['events'] = [];
  for (const step of DEPARTURE_OFFSETS_MS) {
    events.push({
      status: step.status,
      atMs: std + step.offsetFromStdMs + Math.floor(jitter * 0.25),
    });
  }
  const takeoff = std;
  events.push({ status: 'InFlight', atMs: takeoff + Math.floor((bagIndex / Math.max(1, bagsOnFlight)) * 30_000) });
  return {
    events,
    beltId: null,
    gateMs: null,
    firstBagMs: null,
    lastBagMs: null,
    unloadStartMs: null,
  };
}

function planArrival(
  bag: Bag,
  flight: Flight,
  bagIndex: number,
  bagsOnFlight: number,
  beltId: string | null,
): PlannedTimeline {
  const eta = scheduledArrivalMs(flight);
  if (eta == null) {
    return {
      events: [{ status: 'InFlight', atMs: 0, note: 'No schedule' }],
      beltId,
      gateMs: null,
      firstBagMs: null,
      lastBagMs: null,
      unloadStartMs: null,
    };
  }
  const gateMs = eta + PHASE_MS.taxiIn;
  const unloadStart = gateMs + 2 * 60_000;
  const firstBagMs = unloadStart + 10 * 60_000;
  const lastBagMs = unloadStart + 28 * 60_000;
  const span = Math.max(60_000, lastBagMs - firstBagMs);
  const onBeltMs =
    firstBagMs + Math.floor((bagIndex / Math.max(1, bagsOnFlight - 1 || 1)) * span);
  const collectJitter = 4 * 60_000 + Math.floor(bagHash01(`${bag.id}:c`) * 16 * 60_000);
  const collectedMs = onBeltMs + collectJitter;

  const events: PlannedTimeline['events'] = [
    { status: 'InFlight', atMs: eta - PHASE_MS.inbound },
    { status: 'Unloaded', atMs: unloadStart, note: 'Offload at stand' },
    { status: 'OnBelt', atMs: onBeltMs, beltId, note: beltId ? `Belt ${beltId}` : undefined },
    { status: 'Collected', atMs: collectedMs },
  ];

  return {
    events,
    beltId,
    gateMs,
    firstBagMs,
    lastBagMs,
    unloadStartMs: unloadStart,
  };
}

function applySpecial(
  events: PlannedTimeline['events'],
  special: BagLive['special'],
  bagId: string,
): PlannedTimeline['events'] {
  if (!special) return events;
  const sorted = [...events].sort((a, b) => a.atMs - b.atMs);
  if (special === 'Mishandled') {
    // Divert after sorting / unload attempt
    const pivot = sorted.find((e) => e.status === 'Sorting' || e.status === 'Unloaded') ?? sorted[1];
    const at = (pivot?.atMs ?? sorted[0]?.atMs ?? 0) + 5 * 60_000;
    return [
      ...sorted.filter((e) => e.atMs < at && e.status !== 'OnBelt' && e.status !== 'Collected'),
      { status: 'Mishandled', atMs: at, note: `Exception ${bagId}` },
    ];
  }
  if (special === 'Hold') {
    const pivot = sorted.find((e) => e.status === 'Sorting' || e.status === 'Unloaded');
    const at = (pivot?.atMs ?? sorted[0]?.atMs ?? 0) + 2 * 60_000;
    return [
      ...sorted.filter((e) => e.atMs <= at && e.status !== 'Loaded' && e.status !== 'OnBelt'),
      { status: 'Hold', atMs: at, note: 'Security / customs hold' },
    ];
  }
  // Rush — compress later stages earlier
  return sorted.map((e) => {
    if (e.status === 'OnBelt' || e.status === 'Loaded' || e.status === 'Collected') {
      return { ...e, atMs: e.atMs - 8 * 60_000, note: e.note ?? 'Rush bag' };
    }
    return e;
  });
}

function statusAt(events: PlannedTimeline['events'], simTimeMs: number): {
  status: BagStatus;
  history: BagHistoryEntry[];
  beltId: string | null;
} {
  const sorted = [...events].sort((a, b) => a.atMs - b.atMs);
  const history: BagHistoryEntry[] = [];
  let status: BagStatus = sorted[0]?.status ?? 'CheckedIn';
  let beltId: string | null = null;
  for (const e of sorted) {
    if (e.atMs > simTimeMs) break;
    pushHist(history, e.status, e.atMs, e.note);
    status = e.status;
    if (e.beltId !== undefined) beltId = e.beltId ?? null;
  }
  if (history.length === 0 && sorted[0]) {
    // Before first event — show scheduled first status as pending history note
    pushHist(history, sorted[0].status, sorted[0].atMs, 'Scheduled');
    status = sorted[0].status;
  }
  return { status, history, beltId };
}

/** Pure baggage snapshot for a sim instant. */
export function computeBaggageState(
  seedBags: Bag[],
  seedBelts: Belt[],
  flights: Flight[],
  simTimeMs: number,
): BaggageState {
  const flightById = new Map(flights.map((f) => [f.id, f]));
  const bagsByFlight = new Map<string, Bag[]>();
  for (const bag of seedBags) {
    const list = bagsByFlight.get(bag.flightId) ?? [];
    list.push(bag);
    bagsByFlight.set(bag.flightId, list);
  }

  // Precompute belt assignment + arrival delivery windows per flight
  const beltByFlight = new Map<string, string | null>();
  const arrivalMeta = new Map<
    string,
    { firstBagMs: number; lastBagMs: number; unloadStartMs: number; gateMs: number }
  >();

  for (const [flightId, list] of bagsByFlight) {
    const flight = flightById.get(flightId);
    if (!flight) continue;
    if (flight.direction === 'arrival') {
      const beltId = assignBeltId(flightId, flight.terminal, seedBelts);
      beltByFlight.set(flightId, beltId);
      const sample = planArrival(list[0]!, flight, 0, list.length, beltId);
      if (
        sample.firstBagMs != null &&
        sample.lastBagMs != null &&
        sample.unloadStartMs != null &&
        sample.gateMs != null
      ) {
        arrivalMeta.set(flightId, {
          firstBagMs: sample.firstBagMs,
          lastBagMs: sample.lastBagMs,
          unloadStartMs: sample.unloadStartMs,
          gateMs: sample.gateMs,
        });
      }
    } else {
      beltByFlight.set(flightId, null);
    }
  }

  const liveBags: BagLive[] = [];
  for (const bag of seedBags) {
    const flight = flightById.get(bag.flightId);
    if (!flight || flight.status === 'Cancelled' || flight.status === 'Diverted') {
      const special = specialFromSeed(bag);
      liveBags.push({
        id: bag.id,
        tag: bag.tag,
        flightId: bag.flightId,
        flightNo: flight?.flightNo ?? '—',
        direction: flight?.direction ?? 'departure',
        status: special ?? bag.status,
        beltId: null,
        history: bag.history,
        special,
      });
      continue;
    }

    const siblings = bagsByFlight.get(bag.flightId) ?? [bag];
    const bagIndex = siblings.findIndex((b) => b.id === bag.id);
    const special = specialFromSeed(bag);
    const beltId = beltByFlight.get(bag.flightId) ?? null;

    let plan =
      flight.direction === 'arrival'
        ? planArrival(bag, flight, Math.max(0, bagIndex), siblings.length, beltId)
        : planDeparture(bag, flight, Math.max(0, bagIndex), siblings.length);
    plan = { ...plan, events: applySpecial(plan.events, special, bag.id) };

    const { status, history, beltId: activeBelt } = statusAt(plan.events, simTimeMs);
    liveBags.push({
      id: bag.id,
      tag: bag.tag,
      flightId: bag.flightId,
      flightNo: flight.flightNo,
      direction: flight.direction,
      status,
      beltId: status === 'OnBelt' || status === 'Collected' || status === 'Unloaded' ? activeBelt ?? beltId : null,
      history,
      special,
    });
  }

  const belts: BeltLive[] = seedBelts.map((belt) => {
    const onThisBelt = liveBags.filter((b) => b.beltId === belt.id);
    // Prefer flight currently delivering (unload → last bag window)
    let currentFlightId: string | null = null;
    let currentFlightNo: string | null = null;
    let firstBagMs: number | null = null;
    let lastBagMs: number | null = null;
    let bestScore = -1;

    for (const [flightId, meta] of arrivalMeta) {
      if (beltByFlight.get(flightId) !== belt.id) continue;
      const flight = flightById.get(flightId);
      if (!flight) continue;
      const active =
        simTimeMs >= meta.unloadStartMs - 5 * 60_000 && simTimeMs <= meta.lastBagMs + 25 * 60_000;
      if (!active) continue;
      const score = 1_000_000 - Math.abs(simTimeMs - (meta.firstBagMs + meta.lastBagMs) / 2);
      if (score > bestScore) {
        bestScore = score;
        currentFlightId = flightId;
        currentFlightNo = flight.flightNo;
        firstBagMs = meta.firstBagMs;
        lastBagMs = meta.lastBagMs;
      }
    }

    const flightBags = currentFlightId
      ? liveBags.filter((b) => b.flightId === currentFlightId)
      : onThisBelt;
    const bagsOnBelt = flightBags.filter((b) => b.status === 'OnBelt').length;
    const bagsCollected = flightBags.filter((b) => b.status === 'Collected').length;
    const bagsRemaining = flightBags.filter(
      (b) => b.status !== 'Collected' && b.status !== 'Mishandled',
    ).length;

    return {
      id: belt.id,
      label: belt.label,
      terminal: belt.terminal,
      poiRef: belt.poiRef,
      currentFlightId,
      currentFlightNo,
      firstBagMs,
      lastBagMs,
      bagsOnBelt,
      bagsRemaining,
      bagsTotal: flightBags.length,
      bagsCollected,
    };
  });

  const stageOrder: BagStatus[] = [
    'CheckedIn',
    'Screening',
    'Sorting',
    'Loaded',
    'InFlight',
    'Unloaded',
    'OnBelt',
    'Collected',
    'Mishandled',
    'Rush',
    'Hold',
  ];
  const counts = new Map<BagStatus, number>();
  for (const s of stageOrder) counts.set(s, 0);
  for (const b of liveBags) counts.set(b.status, (counts.get(b.status) ?? 0) + 1);

  const windowMs = 10 * 60_000;
  const bhs: BhsStage[] = stageOrder.map((status) => {
    const count = counts.get(status) ?? 0;
    let entered = 0;
    for (const bag of liveBags) {
      const hit = bag.history.find((h) => h.status === status);
      if (!hit) continue;
      const at = Date.parse(hit.at);
      if (Number.isFinite(at) && at <= simTimeMs && at >= simTimeMs - windowMs) entered += 1;
    }
    return {
      status,
      count,
      throughputPerMin: Math.round((entered / (windowMs / 60_000)) * 10) / 10,
    };
  });

  // KPI: first/last bag delivery vs gate time for arrivals that have started delivery
  const deliverySamples: Array<{ firstMin: number; lastMin: number }> = [];
  for (const meta of arrivalMeta.values()) {
    if (simTimeMs < meta.firstBagMs) continue;
    const firstMin = (meta.firstBagMs - meta.gateMs) / 60_000;
    const lastMin = (meta.lastBagMs - meta.gateMs) / 60_000;
    deliverySamples.push({ firstMin, lastMin });
  }
  const mishandledCount = liveBags.filter((b) => b.status === 'Mishandled').length;
  const paxTotal = flights.reduce((s, f) => s + f.passengerCount, 0) || 1;
  const bagsProcessed = liveBags.filter((b) =>
    ['OnBelt', 'Collected', 'Loaded', 'InFlight', 'Unloaded'].includes(b.status),
  ).length;

  const kpis: BaggageKpis = {
    firstBagAvgMin:
      deliverySamples.length === 0
        ? null
        : Math.round(
            (deliverySamples.reduce((s, x) => s + x.firstMin, 0) / deliverySamples.length) * 10,
          ) / 10,
    lastBagAvgMin:
      deliverySamples.length === 0
        ? null
        : Math.round(
            (deliverySamples.reduce((s, x) => s + x.lastMin, 0) / deliverySamples.length) * 10,
          ) / 10,
    mishandledPer1000: Math.round((mishandledCount / paxTotal) * 1000 * 100) / 100,
    bagsProcessed,
    bagsOnBelt: liveBags.filter((b) => b.status === 'OnBelt').length,
    mishandledCount,
    totalBags: liveBags.length,
  };

  return { bags: liveBags, belts, bhs, kpis };
}

/** Search helper used by UI + tests. */
export function findBags(
  bags: BagLive[],
  query: string,
): BagLive[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return bags.filter(
    (b) =>
      b.tag.toLowerCase().includes(q) ||
      b.flightId.toLowerCase().includes(q) ||
      b.flightNo.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q),
  );
}
