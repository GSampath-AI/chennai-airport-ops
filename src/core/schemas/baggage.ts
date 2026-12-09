import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

export const BagStatusSchema = z.enum([
  'CheckedIn',
  'Screening',
  'Sorting',
  'Loaded',
  'InFlight',
  'Unloaded',
  'OnBelt',
  'Collected',
  'Mishandled',
  'Rush',
  'Hold',
]);
export type BagStatus = z.infer<typeof BagStatusSchema>;

export const BagHistoryEntrySchema = z.object({
  status: BagStatusSchema,
  at: IsoDateTimeSchema,
  note: z.string().optional(),
});
export type BagHistoryEntry = z.infer<typeof BagHistoryEntrySchema>;

export const BagSchema = z.object({
  id: z.string(),
  tag: z.string(),
  flightId: z.string(),
  status: BagStatusSchema,
  beltId: z.string().nullable(),
  history: z.array(BagHistoryEntrySchema),
});
export type Bag = z.infer<typeof BagSchema>;

export const BeltSchema = z.object({
  id: z.string(),
  label: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']),
  poiRef: z.string().nullable(),
  currentFlightId: z.string().nullable(),
});
export type Belt = z.infer<typeof BeltSchema>;

export const BagsFileSchema = z.array(BagSchema);
export const BeltsFileSchema = z.array(BeltSchema);
