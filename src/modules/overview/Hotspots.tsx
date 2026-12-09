import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { focusForAlert } from '@/core/ops/alertFocus';
import type { Alert } from '@/core/schemas';
import type { ZoneOccupancy } from '@/core/sim/crowdModel';
import { useFlightsStore, useResourcesStore, useUiStore } from '@/core/store';

interface HotspotsProps {
  zones: ZoneOccupancy[];
  alerts: Alert[];
}

export function Hotspots({ zones, alerts }: HotspotsProps) {
  const equipment = useResourcesStore((s) => s.equipment);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const setRightPanelOpen = useUiStore((s) => s.setRightPanelOpen);
  const requestCameraFocus = useUiStore((s) => s.requestCameraFocus);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);

  const hotZones = [...zones].filter((z) => z.level !== 'green').sort((a, b) => b.occupancyPct - a.occupancyPct).slice(0, 5);
  const hotAlerts = alerts.filter((a) => !a.resolved && a.severity !== 'Info').slice(0, 5);

  const openZone = (z: ZoneOccupancy) => {
    setSelectedFlightId(null);
    setSelectedObjectName(z.modelName);
    setSelectedObjectMeta({
      name: z.modelName,
      type: 'zone',
      userData: { occupancy: `${z.occupancyPct}%`, headcount: z.headcount },
    });
    setRightPanelOpen(true);
    requestCameraFocus({ presetId: 'terminals', objectName: z.modelName, position: null });
    setActiveModule('scene3d');
  };

  const openAlert = (a: Alert) => {
    const focus = focusForAlert(a, equipment);
    setRightPanelOpen(true);
    setActiveModule('scene3d');
    if (focus.flightId) {
      setSelectedFlightId(focus.flightId);
      return;
    }
    setSelectedFlightId(null);
    requestCameraFocus({ presetId: focus.presetId, objectName: focus.objectName, position: null });
  };

  return (
    <Panel title="Hotspots">
      {hotZones.length === 0 && hotAlerts.length === 0 ? (
        <EmptyState message="No amber or red zones, and no open warnings." />
      ) : (
        <ul className="space-y-2">
          {hotZones.map((z) => (
            <li key={z.zoneId}>
              <button
                type="button"
                className="flex min-h-tap w-full items-center justify-between gap-2 rounded border border-border bg-panel-2 px-3 py-2 text-left text-sm hover:border-accent"
                onClick={() => openZone(z)}
              >
                <span>
                  {z.label}
                  <span className="ml-2 font-mono text-xs text-muted">{z.terminal}</span>
                </span>
                <StatusBadge
                  label={`${Math.round(z.occupancyPct)}%`}
                  tone={z.level === 'red' ? 'crit' : 'warn'}
                  icon={z.level === 'red' ? '!' : '▲'}
                />
              </button>
            </li>
          ))}
          {hotAlerts.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="flex min-h-tap w-full items-center justify-between gap-2 rounded border border-border bg-panel-2 px-3 py-2 text-left text-sm hover:border-accent"
                onClick={() => openAlert(a)}
              >
                <span className="truncate">{a.message}</span>
                <StatusBadge
                  label={a.severity}
                  tone={a.severity === 'Critical' ? 'crit' : 'warn'}
                  icon={a.severity === 'Critical' ? '!' : '▲'}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
