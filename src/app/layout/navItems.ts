import type { ModuleId } from '@/core/store/uiStore';

export interface NavItem {
  id: ModuleId;
  label: string;
  short: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', short: 'Home' },
  { id: 'scene3d', label: '3D View', short: '3D' },
  { id: 'flights', label: 'Flights', short: 'Flights' },
  { id: 'terminal', label: 'Terminal', short: 'Term' },
  { id: 'queues', label: 'Queues', short: 'Queue' },
  { id: 'baggage', label: 'Baggage', short: 'Bags' },
  { id: 'resources', label: 'Resources', short: 'Res' },
  { id: 'alerts', label: 'Alerts', short: 'Alert' },
  { id: 'weather', label: 'Weather', short: 'Wx' },
  { id: 'settings', label: 'Settings', short: 'Set' },
];

/** Phone bottom tabs — subset per master prompt */
export const MOBILE_TABS: ModuleId[] = [
  'overview',
  'scene3d',
  'flights',
  'terminal',
  'baggage',
  'alerts',
];
