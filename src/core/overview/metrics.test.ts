import { describe, expect, it } from 'vitest';
import type { Flight, QueuePoint, Zone } from '@/core/schemas';
import { computeOtp } from '@/core/flights/otp';
import type { QueueLive } from '@/core/sim/queueModel';
import { summaryToCsv, summaryToPdf } from './exportSummary';
import {
  avgSecurityWait,
  computeOverviewMetrics,
  dayStartMs,
  movementSeries,
  movementsInHour,
  passengersNow,
  securityWaitSeries,
  stampLive,
} from './metrics';

function flight(partial: Partial<Flight> & Pick<Flight, 'id' | 'direction'>): Flight {
  const t = partial.direction === 'arrival' ? '2026-12-09T10:20:00+05:30' : '2026-12-09T11:10:00+05:30';
  return {
    flightNo: partial.id,
    airline: '6E',
    airlineName: 'IndiGo',
    origin: 'DEL',
    destination: 'MAA',
    sta: partial.direction === 'arrival' ? t : undefined,
    eta: partial.direction === 'arrival' ? t : undefined,
    std: partial.direction === 'departure' ? t : undefined,
    etd: partial.direction === 'departure' ? t : undefined,
    gateId: null,
    standId: null,
    terminal: 'T1',
    status: 'Scheduled',
    aircraftId: 'AC',
    passengerCount: 100,
    bagCount: 40,
    delayMinutes: 0,
    delayCause: null,
    ...partial,
  };
}

describe('overview metrics match module totals', () => {
  const flights = [
    flight({ id: 'A', direction: 'arrival', delayMinutes: 0 }),
    flight({ id: 'B', direction: 'arrival', delayMinutes: 40, status: 'Delayed' }),
    flight({ id: 'C', direction: 'departure', delayMinutes: 0 }),
  ];
  const queues: QueueLive[] = [
    {
      id: 'SEC',
      kind: 'security',
      label: 'Security',
      terminal: 'T2',
      openLanes: 2,
      recommendedLanes: 2,
      arrivalRatePerMin: 1,
      queueLength: 10,
      waitMin: 12,
      targetWaitMin: 15,
      serviceRatePerMin: 1,
      suggestOpenLane: false,
    },
    {
      id: 'SEC2',
      kind: 'security',
      label: 'Security 2',
      terminal: 'T1',
      openLanes: 2,
      recommendedLanes: 2,
      arrivalRatePerMin: 1,
      queueLength: 4,
      waitMin: 8,
      targetWaitMin: 15,
      serviceRatePerMin: 1,
      suggestOpenLane: false,
    },
    {
      id: 'CI',
      kind: 'check_in',
      label: 'Check-in',
      terminal: 'T1',
      openLanes: 4,
      recommendedLanes: 4,
      arrivalRatePerMin: 1,
      queueLength: 4,
      waitMin: 30,
      targetWaitMin: 15,
      serviceRatePerMin: 1,
      suggestOpenLane: true,
    },
  ];

  it('uses the flights OTP percentage, terminal headcount, security wait, and open alerts', () => {
    const at = Date.parse('2026-12-09T10:30:00+05:30');
    const metrics = computeOverviewMetrics({
      flights,
      occupancy: [
        {
          zoneId: 'z',
          modelName: 'z',
          terminal: 'T1',
          label: 'Hall',
          function: null,
          headcount: 40,
          capacity: 100,
          occupancyPct: 40,
          level: 'green',
          forecast15: 0,
          forecast60: 0,
        },
        {
          zoneId: 'z2',
          modelName: 'z2',
          terminal: 'T2',
          label: 'Hall 2',
          function: null,
          headcount: 25,
          capacity: 100,
          occupancyPct: 25,
          level: 'green',
          forecast15: 0,
          forecast60: 0,
        },
      ],
      queues,
      bagsProcessed: 18,
      alerts: [{ resolved: false }, { resolved: true }, { resolved: false }],
      simTimeMs: at,
    });

    expect(metrics.flightsToday).toBe(flights.length);
    expect(metrics.onTimePct).toBe(computeOtp(flights).onTimePct);
    expect(metrics.paxNow).toBe(passengersNow([{ headcount: 40 }, { headcount: 25 }]));
    expect(metrics.avgSecurityWaitMin).toBe(avgSecurityWait(queues));
    expect(metrics.avgSecurityWaitMin).toBe(10);
    expect(metrics.bagsProcessed).toBe(18);
    expect(metrics.openAlerts).toBe(2);
    expect(metrics.movementsPerHour).toBe(2);
    expect(movementsInHour(flights, Date.parse('2026-12-09T11:00:00+05:30'))).toBe(1);
  });

  it('puts the current hour movement count on the matching sparkline slot', () => {
    const start = dayStartMs('2026-12-09');
    const at = Date.parse('2026-12-09T10:30:00+05:30');
    const series = stampLive(movementSeries(flights, start), start, at, movementsInHour(flights, at));
    const slot = Math.floor((at - start) / 3600_000);
    expect(series[slot]).toBe(movementsInHour(flights, at));
    expect(series[slot + 1]).toBe(0);
  });

  it('exports the same totals to CSV and a PDF', () => {
    const metrics = computeOverviewMetrics({
      flights,
      occupancy: [],
      queues,
      bagsProcessed: 18,
      alerts: [{ resolved: false }],
      simTimeMs: Date.parse('2026-12-09T10:30:00+05:30'),
    });
    const input = {
      simDay: '2026-12-09',
      clock: '10:30',
      metrics,
      activeRunway: '07' as const,
      redZones: 1,
    };
    const csv = summaryToCsv(input);
    expect(csv).toContain(`Flights today,${metrics.flightsToday}`);
    expect(csv).toContain(`On-time %,${metrics.onTimePct}`);
    expect(csv).toContain(`Bags processed,${metrics.bagsProcessed}`);
    const pdf = new TextDecoder().decode(summaryToPdf(input));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain(`Flights today: ${metrics.flightsToday}`);
    expect(pdf).toContain('%%EOF');
  });
});

describe('security series uses the queue model', () => {
  it('returns zeros when there is no security lane', () => {
    const zones: Zone[] = [];
    const points: QueuePoint[] = [];
    const start = dayStartMs('2026-12-09');
    expect(securityWaitSeries(points, zones, [], start, 3)).toEqual([0, 0, 0]);
  });
});
