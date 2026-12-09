import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AlertsFileSchema,
  AircraftFileSchema,
  BagsFileSchema,
  BeltsFileSchema,
  EquipmentFileSchema,
  FlightsFileSchema,
  GatesFileSchema,
  MetaSchema,
  QueuePointsFileSchema,
  RunwaysFileSchema,
  SeedBundleSchema,
  StaffFileSchema,
  StandsFileSchema,
  TerminalsFileSchema,
  VehiclesFileSchema,
  WeatherFileSchema,
  ZonesFileSchema,
} from '@/core/schemas';

const seedDir = path.resolve(process.cwd(), 'data/seed');

function read(name: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(seedDir, name), 'utf8')) as unknown;
}

describe('generated seed files', () => {
  it('exist on disk', () => {
    expect(fs.existsSync(path.join(seedDir, 'meta.json'))).toBe(true);
  });

  it('validate as a SeedBundle', () => {
    const bundle = {
      meta: MetaSchema.parse(read('meta.json')),
      runways: RunwaysFileSchema.parse(read('runways.json')),
      stands: StandsFileSchema.parse(read('stands.json')),
      gates: GatesFileSchema.parse(read('gates.json')),
      terminals: TerminalsFileSchema.parse(read('terminals.json')),
      zones: ZonesFileSchema.parse(read('zones.json')),
      queuePoints: QueuePointsFileSchema.parse(read('queue_points.json')),
      flights: FlightsFileSchema.parse(read('flights.json')),
      aircraft: AircraftFileSchema.parse(read('aircraft.json')),
      bags: BagsFileSchema.parse(read('bags.json')),
      belts: BeltsFileSchema.parse(read('belts.json')),
      staff: StaffFileSchema.parse(read('staff.json')),
      vehicles: VehiclesFileSchema.parse(read('vehicles.json')),
      equipment: EquipmentFileSchema.parse(read('equipment.json')),
      weather: WeatherFileSchema.parse(read('weather.json')),
      alerts: AlertsFileSchema.parse(read('alerts.seed.json')),
    };
    expect(SeedBundleSchema.parse(bundle).flights.length).toBeGreaterThan(100);
  });
});
