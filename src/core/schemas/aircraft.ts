import { z } from 'zod';
import { Vec3Schema } from './common';

export const AircraftSchema = z.object({
  id: z.string(),
  type: z.string(),
  registration: z.string(),
  airline: z.string(),
  seats: z.number().int().positive(),
  initialStandId: z.string().nullable(),
  initialPosition: Vec3Schema.nullable(),
});
export type Aircraft = z.infer<typeof AircraftSchema>;

export const AircraftFileSchema = z.array(AircraftSchema);
