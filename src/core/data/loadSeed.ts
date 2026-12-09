import { ZodError, type ZodType } from 'zod';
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
  TaxiGraphFileSchema,
  VehiclesFileSchema,
  WeatherFileSchema,
  ZonesFileSchema,
  type SeedBundle,
} from '@/core/schemas';

export class SeedValidationError extends Error {
  readonly issues: string[];

  constructor(file: string, error: ZodError) {
    const issues = error.issues.map(
      (i) => `${file}: ${i.path.join('.') || '(root)'} — ${i.message}`,
    );
    super(`Seed validation failed for ${file}\n${issues.join('\n')}`);
    this.name = 'SeedValidationError';
    this.issues = issues;
  }
}

async function fetchJson(path: string): Promise<unknown> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Failed to load ${path}: HTTP ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<unknown>;
}

function parseFile<T>(file: string, schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new SeedValidationError(file, result.error);
  }
  return result.data;
}

const SEED_BASE = '/data/seed';

/** Load and Zod-validate every seed file. Throws SeedValidationError with clear paths. */
export async function loadSeedBundle(): Promise<SeedBundle> {
  const [
    meta,
    runways,
    stands,
    gates,
    terminals,
    zones,
    queuePoints,
    flights,
    aircraft,
    bags,
    belts,
    staff,
    vehicles,
    equipment,
    weather,
    alerts,
    taxiGraph,
  ] = await Promise.all([
    fetchJson(`${SEED_BASE}/meta.json`).then((d) => parseFile('meta.json', MetaSchema, d)),
    fetchJson(`${SEED_BASE}/runways.json`).then((d) =>
      parseFile('runways.json', RunwaysFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/stands.json`).then((d) =>
      parseFile('stands.json', StandsFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/gates.json`).then((d) => parseFile('gates.json', GatesFileSchema, d)),
    fetchJson(`${SEED_BASE}/terminals.json`).then((d) =>
      parseFile('terminals.json', TerminalsFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/zones.json`).then((d) => parseFile('zones.json', ZonesFileSchema, d)),
    fetchJson(`${SEED_BASE}/queue_points.json`).then((d) =>
      parseFile('queue_points.json', QueuePointsFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/flights.json`).then((d) =>
      parseFile('flights.json', FlightsFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/aircraft.json`).then((d) =>
      parseFile('aircraft.json', AircraftFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/bags.json`).then((d) => parseFile('bags.json', BagsFileSchema, d)),
    fetchJson(`${SEED_BASE}/belts.json`).then((d) => parseFile('belts.json', BeltsFileSchema, d)),
    fetchJson(`${SEED_BASE}/staff.json`).then((d) => parseFile('staff.json', StaffFileSchema, d)),
    fetchJson(`${SEED_BASE}/vehicles.json`).then((d) =>
      parseFile('vehicles.json', VehiclesFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/equipment.json`).then((d) =>
      parseFile('equipment.json', EquipmentFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/weather.json`).then((d) =>
      parseFile('weather.json', WeatherFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/alerts.seed.json`).then((d) =>
      parseFile('alerts.seed.json', AlertsFileSchema, d),
    ),
    fetchJson(`${SEED_BASE}/taxi_graph.json`).then((d) =>
      parseFile('taxi_graph.json', TaxiGraphFileSchema, d),
    ),
  ]);

  const bundle = {
    meta,
    runways,
    stands,
    gates,
    terminals,
    zones,
    queuePoints,
    flights,
    aircraft,
    bags,
    belts,
    staff,
    vehicles,
    equipment,
    weather,
    alerts,
    taxiGraph,
  };

  const whole = SeedBundleSchema.safeParse(bundle);
  if (!whole.success) {
    throw new SeedValidationError('(bundle)', whole.error);
  }
  return whole.data;
}
