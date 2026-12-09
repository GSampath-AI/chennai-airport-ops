import { create } from 'zustand';
import type { Alert } from '@/core/schemas';

export interface IncidentEntry {
  alertId: string;
  action: 'acknowledge' | 'resolve';
  note: string | null;
  at: string;
  message: string;
  severity: Alert['severity'];
}

interface SessionPatch {
  acknowledged: boolean;
  resolved: boolean;
  note: string | null;
}

interface AlertsState {
  alerts: Alert[];
  incidentLog: IncidentEntry[];
  soundEnabled: boolean;
  selectedAlertId: string | null;
  setAlerts: (alerts: Alert[]) => void;
  acknowledge: (id: string, note?: string) => void;
  resolve: (id: string, note?: string) => void;
  setSoundEnabled: (on: boolean) => void;
  setSelectedAlertId: (id: string | null) => void;
}

function applySession(incoming: Alert[], session: Record<string, SessionPatch>): Alert[] {
  return incoming.map((a) => {
    const s = session[a.id];
    if (!s) return a;
    return { ...a, acknowledged: s.acknowledged, resolved: s.resolved, note: s.note };
  });
}

export const useAlertsStore = create<AlertsState>((set, get) => {
  const session: Record<string, SessionPatch> = {};

  return {
    alerts: [],
    incidentLog: [],
    soundEnabled: true,
    selectedAlertId: null,
    setAlerts: (incoming) => set({ alerts: applySession(incoming, session) }),
    acknowledge: (id, note) => {
      const current = get().alerts.find((a) => a.id === id);
      session[id] = {
        acknowledged: true,
        resolved: session[id]?.resolved ?? current?.resolved ?? false,
        note: note ?? session[id]?.note ?? current?.note ?? null,
      };
      const entry: IncidentEntry = {
        alertId: id,
        action: 'acknowledge',
        note: session[id]!.note,
        at: new Date().toISOString(),
        message: current?.message ?? id,
        severity: current?.severity ?? 'Info',
      };
      set({
        alerts: applySession(get().alerts, session),
        incidentLog: [...get().incidentLog, entry],
      });
    },
    resolve: (id, note) => {
      const current = get().alerts.find((a) => a.id === id);
      session[id] = {
        acknowledged: true,
        resolved: true,
        note: note ?? session[id]?.note ?? current?.note ?? null,
      };
      const entry: IncidentEntry = {
        alertId: id,
        action: 'resolve',
        note: session[id]!.note,
        at: new Date().toISOString(),
        message: current?.message ?? id,
        severity: current?.severity ?? 'Info',
      };
      set({
        alerts: applySession(get().alerts, session),
        incidentLog: [...get().incidentLog, entry],
      });
    },
    setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
    setSelectedAlertId: (selectedAlertId) => set({ selectedAlertId }),
  };
});
