import { z } from 'zod';
import { IsoDateTimeSchema, SeveritySchema } from './common';

export const AlertTypeSchema = z.enum([
  'gate_conflict',
  'runway_incursion_risk',
  'overcrowding',
  'long_queue',
  'baggage_jam',
  'equipment_down',
  'weather',
  'flight_delay',
]);
export type AlertType = z.infer<typeof AlertTypeSchema>;

export const AlertSchema = z.object({
  id: z.string(),
  severity: SeveritySchema,
  area: z.string(),
  type: AlertTypeSchema,
  message: z.string(),
  locationRef: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
  acknowledged: z.boolean().default(false),
  resolved: z.boolean().default(false),
  note: z.string().nullable().optional(),
});
export type Alert = z.infer<typeof AlertSchema>;

export const AlertsFileSchema = z.array(AlertSchema);
