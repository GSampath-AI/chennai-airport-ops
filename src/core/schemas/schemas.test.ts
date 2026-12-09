import { describe, expect, it } from 'vitest';
import { FlightSchema, MetaSchema, SeedBundleSchema } from './index';

describe('MetaSchema', () => {
  it('accepts MAA meta', () => {
    const parsed = MetaSchema.parse({
      airportIata: 'MAA',
      airportName: 'Chennai International Airport',
      timezone: 'Asia/Kolkata',
      simDay: '2026-12-09',
      randomSeed: 1,
      generatedAt: '2026-12-09T00:00:00.000Z',
    });
    expect(parsed.airportIata).toBe('MAA');
  });
});

describe('FlightSchema', () => {
  it('rejects invalid status', () => {
    const result = FlightSchema.safeParse({
      id: 'FL_1',
      flightNo: '6E101',
      airline: '6E',
      airlineName: 'IndiGo',
      direction: 'departure',
      origin: 'MAA',
      destination: 'BLR',
      gateId: null,
      standId: null,
      terminal: 'T1',
      status: 'FlyingSomewhere',
      aircraftId: 'AC_1',
      passengerCount: 10,
      bagCount: 5,
      delayMinutes: 0,
      delayCause: null,
    });
    expect(result.success).toBe(false);
  });
});

describe('SeedBundleSchema', () => {
  it('requires all entity collections', () => {
    const result = SeedBundleSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});
