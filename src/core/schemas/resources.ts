import { z } from 'zod';
import { EquipmentStatusSchema, Vec3Schema } from './common';

export const StaffSchema = z.object({
  id: z.string(),
  role: z.string(),
  area: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']).nullable(),
  onDuty: z.boolean(),
});
export type Staff = z.infer<typeof StaffSchema>;

export const VehicleKindSchema = z.enum(['tug', 'bus', 'fuel_truck', 'belt_loader', 'pushback']);
export type VehicleKind = z.infer<typeof VehicleKindSchema>;

export const VehicleSchema = z.object({
  id: z.string(),
  kind: VehicleKindSchema,
  label: z.string(),
  status: z.enum(['Idle', 'EnRoute', 'Busy', 'Maintenance']),
  position: Vec3Schema,
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const EquipmentSchema = z.object({
  id: z.string(),
  modelName: z.string().nullable(),
  kind: z.enum(['jet_bridge', 'escalator', 'lift', 'xray', 'belt', 'other']),
  label: z.string(),
  terminal: z.enum(['T1', 'T2', 'T4']).nullable(),
  status: EquipmentStatusSchema,
});
export type Equipment = z.infer<typeof EquipmentSchema>;

export const StaffFileSchema = z.array(StaffSchema);
export const VehiclesFileSchema = z.array(VehicleSchema);
export const EquipmentFileSchema = z.array(EquipmentSchema);
