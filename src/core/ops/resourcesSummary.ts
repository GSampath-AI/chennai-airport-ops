import type { Equipment, Staff, Vehicle } from '@/core/schemas';

export interface StaffGroup {
  area: string;
  role: string;
  onDuty: number;
  total: number;
}

export function summarizeStaff(staff: Staff[]): StaffGroup[] {
  const map = new Map<string, StaffGroup>();
  for (const s of staff) {
    const key = `${s.area}|${s.role}`;
    const row = map.get(key) ?? { area: s.area, role: s.role, onDuty: 0, total: 0 };
    row.total += 1;
    if (s.onDuty) row.onDuty += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => a.area.localeCompare(b.area) || a.role.localeCompare(b.role));
}

export function countByStatus<T extends { status: string }>(items: T[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of items) {
    out[item.status] = (out[item.status] ?? 0) + 1;
  }
  return out;
}

export function equipmentDown(equipment: Equipment[]): Equipment[] {
  return equipment.filter((e) => e.status !== 'Up');
}

export function vehiclesByKind(vehicles: Vehicle[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of vehicles) out[v.kind] = (out[v.kind] ?? 0) + 1;
  return out;
}
