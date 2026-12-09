import { z } from 'zod';
import { Vec3Schema } from './common';

export const TaxiGraphFileSchema = z.object({
  edges: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.string(),
      standId: z.string().nullable(),
      points: z.array(Vec3Schema).min(1),
    }),
  ),
  stands: z.record(z.string(), Vec3Schema),
  runways: z.record(z.string(), z.array(Vec3Schema)),
  terminals: z.array(
    z.object({
      id: z.string(),
      min: z.tuple([z.number(), z.number()]),
      max: z.tuple([z.number(), z.number()]),
    }),
  ),
});

export type TaxiGraphFile = z.infer<typeof TaxiGraphFileSchema>;
