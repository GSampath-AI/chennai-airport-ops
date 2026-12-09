import { z } from 'zod';

export const MetaSchema = z.object({
  airportIata: z.literal('MAA'),
  airportName: z.string(),
  timezone: z.literal('Asia/Kolkata'),
  simDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  randomSeed: z.number().int(),
  generatedAt: z.string(),
  notes: z.string().optional(),
});
export type Meta = z.infer<typeof MetaSchema>;
