export * from './common';
export * from './meta';
export * from './flight';
export * from './aircraft';
export * from './airport';
export * from './queue';
export * from './baggage';
export * from './resources';
export * from './weather';
export * from './alert';
export * from './taxiGraph';

import { z } from 'zod';
import { MetaSchema } from './meta';
import { FlightsFileSchema } from './flight';
import { AircraftFileSchema } from './aircraft';
import {
  GatesFileSchema,
  RunwaysFileSchema,
  StandsFileSchema,
  TerminalsFileSchema,
  ZonesFileSchema,
} from './airport';
import { QueuePointsFileSchema } from './queue';
import { BagsFileSchema, BeltsFileSchema } from './baggage';
import { EquipmentFileSchema, StaffFileSchema, VehiclesFileSchema } from './resources';
import { WeatherFileSchema } from './weather';
import { AlertsFileSchema } from './alert';
import { TaxiGraphFileSchema } from './taxiGraph';

export const SeedBundleSchema = z.object({
  meta: MetaSchema,
  runways: RunwaysFileSchema,
  stands: StandsFileSchema,
  gates: GatesFileSchema,
  terminals: TerminalsFileSchema,
  zones: ZonesFileSchema,
  queuePoints: QueuePointsFileSchema,
  flights: FlightsFileSchema,
  aircraft: AircraftFileSchema,
  bags: BagsFileSchema,
  belts: BeltsFileSchema,
  staff: StaffFileSchema,
  vehicles: VehiclesFileSchema,
  equipment: EquipmentFileSchema,
  weather: WeatherFileSchema,
  alerts: AlertsFileSchema,
  taxiGraph: TaxiGraphFileSchema.nullable().optional(),
});
export type SeedBundle = z.infer<typeof SeedBundleSchema>;
