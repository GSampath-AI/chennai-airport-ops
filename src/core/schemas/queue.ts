import { z } from 'zod';
import { Vec3Schema } from './common';

export const QueueKindSchema = z.enum([
  'check_in',
  'bag_drop',
  'security',
  'immigration',
  'emigration',
  'boarding',
  'taxi_stand',
]);
export type QueueKind = z.infer<typeof QueueKindSchema>;

export const QueuePointSchema = z.object({
  id: z.string(),
  kind: QueueKindSchema,
  label: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']).nullable(),
  locationRef: z.string(),
  openLanes: z.number().int().nonnegative(),
  serviceRatePerMin: z.number().positive(),
  targetWaitMin: z.number().positive(),
  centroid: Vec3Schema.nullable(),
});
export type QueuePoint = z.infer<typeof QueuePointSchema>;

export const QueuePointsFileSchema = z.array(QueuePointSchema);
