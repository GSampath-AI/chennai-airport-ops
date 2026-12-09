import { describe, expect, it } from 'vitest';
import type { QueuePoint } from '@/core/schemas';
import type { ZoneOccupancy } from './crowdModel';
import { computeQueueLive } from './queueModel';

const queue: QueuePoint = {
  id: 'CHK_1',
  kind: 'security',
  label: 'Security',
  terminal: 'T2',
  locationRef: 'x',
  openLanes: 2,
  serviceRatePerMin: 1,
  targetWaitMin: 15,
  centroid: null,
};

const busyZone: ZoneOccupancy = {
  zoneId: 'z1',
  modelName: 'z1',
  terminal: 'T2',
  label: 'Security',
  function: 'Security',
  headcount: 400,
  capacity: 400,
  occupancyPct: 100,
  level: 'red',
  forecast15: 400,
  forecast60: 300,
};

describe('queue model', () => {
  it('suggests opening a lane when wait exceeds target', () => {
    const live = computeQueueLive([queue], [], [busyZone], Date.now())[0]!;
    expect(live.waitMin).toBeGreaterThan(queue.targetWaitMin);
    expect(live.suggestOpenLane).toBe(true);
    expect(live.recommendedLanes).toBeGreaterThan(queue.openLanes);
  });
});
