import { z } from 'zod';
import { Vec3Schema } from './common';

export const RunwaySchema = z.object({
  id: z.string(),
  modelName: z.string(),
  designator: z.string(),
  lengthM: z.number().positive(),
  widthM: z.number().positive(),
  headingTrue: z.number(),
});
export type Runway = z.infer<typeof RunwaySchema>;

export const StandSchema = z.object({
  id: z.string(),
  modelName: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']).nullable(),
  bay: z.string().nullable(),
  contact: z.boolean(),
  verified: z.boolean(),
  estimated: z.boolean(),
  aerobridge: z.string().nullable(),
  apron: z.string().nullable(),
  centroid: Vec3Schema.nullable(),
});
export type Stand = z.infer<typeof StandSchema>;

export const GateSchema = z.object({
  id: z.string(),
  label: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']),
  standId: z.string().nullable(),
  poiRef: z.string().nullable(),
  kind: z.enum(['boarding', 'bus', 'entry', 'exit']),
});
export type Gate = z.infer<typeof GateSchema>;

export const TerminalSchema = z.object({
  id: z.enum(['T1', 'T2', 'T4']),
  modelName: z.string(),
  name: z.string(),
  floors: z.array(z.string()),
});
export type Terminal = z.infer<typeof TerminalSchema>;

export const ZoneSchema = z.object({
  id: z.string(),
  modelName: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']),
  level: z.string(),
  floor: z.string(),
  label: z.string(),
  areaM2: z.number().nonnegative(),
  function: z.string().nullable(),
  capacity: z.number().int().positive(),
  centroid: Vec3Schema.nullable(),
});
export type Zone = z.infer<typeof ZoneSchema>;

export const RunwaysFileSchema = z.array(RunwaySchema);
export const StandsFileSchema = z.array(StandSchema);
export const GatesFileSchema = z.array(GateSchema);
export const TerminalsFileSchema = z.array(TerminalSchema);
export const ZonesFileSchema = z.array(ZoneSchema);
