import { z } from 'zod';

export const IsoDateTimeSchema = z.string().datetime({ offset: true });

export const SeveritySchema = z.enum(['Info', 'Warning', 'Critical']);
export type Severity = z.infer<typeof SeveritySchema>;

export const EquipmentStatusSchema = z.enum(['Up', 'Down', 'Maintenance']);
export type EquipmentStatus = z.infer<typeof EquipmentStatusSchema>;

export const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);
export type Vec3 = z.infer<typeof Vec3Schema>;
