import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

export const FlightStatusSchema = z.enum([
  'Scheduled',
  'Boarding',
  'Delayed',
  'Departed',
  'Landed',
  'Cancelled',
  'Diverted',
  'Inbound',
  'TaxiIn',
  'AtGate',
  'Pushback',
  'TaxiOut',
  'TakeOff',
]);
export type FlightStatus = z.infer<typeof FlightStatusSchema>;

export const FlightSchema = z.object({
  id: z.string(),
  flightNo: z.string(),
  airline: z.string(),
  airlineName: z.string(),
  direction: z.enum(['arrival', 'departure']),
  origin: z.string(),
  destination: z.string(),
  sta: IsoDateTimeSchema.optional(),
  std: IsoDateTimeSchema.optional(),
  eta: IsoDateTimeSchema.optional(),
  etd: IsoDateTimeSchema.optional(),
  gateId: z.string().nullable(),
  standId: z.string().nullable(),
  terminal: z.enum(['T1', 'T2', 'T4']),
  status: FlightStatusSchema,
  aircraftId: z.string(),
  passengerCount: z.number().int().nonnegative(),
  bagCount: z.number().int().nonnegative(),
  delayMinutes: z.number().int(),
  delayCause: z.string().nullable(),
});
export type Flight = z.infer<typeof FlightSchema>;

export const FlightsFileSchema = z.array(FlightSchema);
