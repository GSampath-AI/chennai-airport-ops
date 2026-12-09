import type { Flight, QueuePoint } from '@/core/schemas';
import type { ZoneOccupancy } from './crowdModel';

export interface QueueLive {
  id: string;
  kind: QueuePoint['kind'];
  label: string;
  terminal: QueuePoint['terminal'];
  openLanes: number;
  recommendedLanes: number;
  arrivalRatePerMin: number;
  queueLength: number;
  waitMin: number;
  targetWaitMin: number;
  serviceRatePerMin: number;
  suggestOpenLane: boolean;
}

function kindToFunctions(kind: QueuePoint['kind']): string[] {
  switch (kind) {
    case 'check_in':
      return ['Check_In'];
    case 'bag_drop':
      return ['Check_In'];
    case 'security':
      return ['Security'];
    case 'immigration':
      return ['Immigration', 'Arrivals_Hall'];
    case 'emigration':
      return ['Immigration'];
    case 'boarding':
      return ['Security', 'Food_Court'];
    case 'taxi_stand':
      return ['Arrivals_Hall'];
    default:
      return [];
  }
}

function arrivalRate(
  q: QueuePoint,
  flights: Flight[],
  zones: ZoneOccupancy[],
  simTimeMs: number,
): number {
  const fns = kindToFunctions(q.kind);
  const zoneHead = zones
    .filter((z) => (!q.terminal || z.terminal === q.terminal) && fns.includes(z.function ?? ''))
    .reduce((s, z) => s + z.headcount, 0);

  // Convert dwell headcount to rough throughput (people leaving zone per minute)
  let rate = zoneHead / 25;

  // Boarding / taxi: bump near flight events
  if (q.kind === 'boarding' || q.kind === 'taxi_stand') {
    let bump = 0;
    for (const f of flights) {
      if (q.terminal && f.terminal !== q.terminal) continue;
      if (f.status === 'Cancelled' || f.status === 'Diverted') continue;
      if (q.kind === 'boarding' && f.direction === 'departure') {
        const t = Date.parse(f.etd ?? f.std ?? '');
        const mins = (t - simTimeMs) / 60_000;
        if (mins > 0 && mins < 40) bump += f.passengerCount / 40;
      }
      if (q.kind === 'taxi_stand' && f.direction === 'arrival') {
        const t = Date.parse(f.eta ?? f.sta ?? '');
        const mins = (simTimeMs - t) / 60_000;
        if (mins > 0 && mins < 50) bump += f.passengerCount / 50;
      }
    }
    rate += bump;
  }

  return Math.max(0, Math.round(rate * 10) / 10);
}

export function computeQueueLive(
  queues: QueuePoint[],
  flights: Flight[],
  zones: ZoneOccupancy[],
  simTimeMs: number,
): QueueLive[] {
  return queues.map((q) => {
    const arrivalRatePerMin = arrivalRate(q, flights, zones, simTimeMs);
    const capacityPerMin = Math.max(0.1, q.openLanes * q.serviceRatePerMin);
    const recommendedLanes = Math.max(
      1,
      Math.ceil(arrivalRatePerMin / Math.max(0.1, q.serviceRatePerMin)),
    );
    // Simple M/M/c-ish backlog: excess arrival accumulates into queue
    const backlog = Math.max(0, arrivalRatePerMin - capacityPerMin) * 12;
    const queueLength = Math.round(backlog + arrivalRatePerMin * 2);
    const waitMin = Math.round((queueLength / capacityPerMin) * 10) / 10;
    const suggestOpenLane = waitMin > q.targetWaitMin || recommendedLanes > q.openLanes;

    return {
      id: q.id,
      kind: q.kind,
      label: q.label,
      terminal: q.terminal,
      openLanes: q.openLanes,
      recommendedLanes,
      arrivalRatePerMin,
      queueLength,
      waitMin,
      targetWaitMin: q.targetWaitMin,
      serviceRatePerMin: q.serviceRatePerMin,
      suggestOpenLane,
    };
  });
}
