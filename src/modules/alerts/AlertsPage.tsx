import { useMemo, useState } from 'react';
import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { focusForAlert } from '@/core/ops/alertFocus';
import type { Alert, Severity } from '@/core/schemas';
import {
  useAlertsStore,
  useFlightsStore,
  useResourcesStore,
  useUiStore,
} from '@/core/store';

function tone(severity: Severity): 'ok' | 'warn' | 'crit' | 'neutral' {
  if (severity === 'Critical') return 'crit';
  if (severity === 'Warning') return 'warn';
  return 'neutral';
}

export function AlertsPage() {
  const alerts = useAlertsStore((s) => s.alerts);
  const log = useAlertsStore((s) => s.incidentLog);
  const acknowledge = useAlertsStore((s) => s.acknowledge);
  const resolve = useAlertsStore((s) => s.resolve);
  const soundEnabled = useAlertsStore((s) => s.soundEnabled);
  const setSoundEnabled = useAlertsStore((s) => s.setSoundEnabled);
  const selectedId = useAlertsStore((s) => s.selectedAlertId);
  const setSelectedId = useAlertsStore((s) => s.setSelectedAlertId);
  const equipment = useResourcesStore((s) => s.equipment);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const setRightPanelOpen = useUiStore((s) => s.setRightPanelOpen);
  const requestCameraFocus = useUiStore((s) => s.requestCameraFocus);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);

  const [severity, setSeverity] = useState<'All' | Severity>('All');
  const [area, setArea] = useState('All');
  const [showResolved, setShowResolved] = useState(false);
  const [note, setNote] = useState('');

  const areas = useMemo(
    () => ['All', ...Array.from(new Set(alerts.map((a) => a.area))).sort()],
    [alerts],
  );

  const visible = alerts.filter((a) => {
    if (!showResolved && a.resolved) return false;
    if (severity !== 'All' && a.severity !== severity) return false;
    if (area !== 'All' && a.area !== area) return false;
    return true;
  });

  const openAlert = (a: Alert) => {
    const focus = focusForAlert(a, equipment);
    setSelectedId(a.id);
    setRightPanelOpen(true);
    setActiveModule('scene3d');
    if (focus.flightId) {
      setSelectedFlightId(focus.flightId);
      return;
    }
    setSelectedFlightId(null);
    requestCameraFocus({
      presetId: focus.presetId,
      objectName: focus.objectName,
      position: null,
    });
    if (focus.objectName) {
      setSelectedObjectName(focus.objectName);
      setSelectedObjectMeta({
        name: focus.objectName,
        type: a.type,
        userData: { severity: a.severity, area: a.area, message: a.message },
      });
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <Panel
        title="Alerts & incidents"
        actions={
          <label className="flex min-h-tap items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
            />
            Critical sound
          </label>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <select
            className="min-h-tap rounded border border-border bg-panel-2 px-2 text-xs"
            value={severity}
            onChange={(e) => setSeverity(e.target.value as 'All' | Severity)}
            aria-label="Filter severity"
          >
            {['All', 'Critical', 'Warning', 'Info'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className="min-h-tap rounded border border-border bg-panel-2 px-2 text-xs"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            aria-label="Filter area"
          >
            {areas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <label className="flex min-h-tap items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
            />
            Show resolved
          </label>
        </div>

        {visible.length === 0 ? (
          <EmptyState message="No alerts match these filters." />
        ) : (
          <ul className="space-y-2">
            {visible.map((a) => (
              <li
                key={a.id}
                className={`rounded border px-3 py-3 text-sm ${
                  selectedId === a.id ? 'border-accent bg-accent/10' : 'border-border bg-panel-2'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={a.severity}
                    tone={tone(a.severity)}
                    icon={a.severity === 'Critical' ? '!' : a.severity === 'Warning' ? '▲' : 'i'}
                  />
                  <span className="text-muted">{a.area}</span>
                  <span className="font-mono text-xs text-muted">{a.type}</span>
                  {a.resolved ? <StatusBadge label="Resolved" tone="ok" icon="✓" /> : null}
                  {a.acknowledged && !a.resolved ? (
                    <StatusBadge label="Ack" tone="neutral" icon="✓" />
                  ) : null}
                </div>
                <p className="mt-2 text-ink">{a.message}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="min-h-tap rounded border border-accent px-3 text-xs hover:bg-accent/20"
                    onClick={() => openAlert(a)}
                  >
                    Fly to
                  </button>
                  <button
                    type="button"
                    className="min-h-tap rounded border border-border px-3 text-xs hover:bg-panel"
                    disabled={a.acknowledged}
                    onClick={() => acknowledge(a.id, note || undefined)}
                  >
                    Acknowledge
                  </button>
                  <button
                    type="button"
                    className="min-h-tap rounded border border-border px-3 text-xs hover:bg-panel"
                    disabled={a.resolved}
                    onClick={() => resolve(a.id, note || undefined)}
                  >
                    Resolve
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <label className="mt-3 block text-xs text-muted" htmlFor="alert-note">
          Note (applied on ack / resolve)
        </label>
        <input
          id="alert-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 w-full min-h-tap rounded border border-border bg-panel-2 px-3 text-sm text-ink"
          placeholder="Optional session note"
        />
      </Panel>

      <Panel title="Incident log (this session)">
        {log.length === 0 ? (
          <EmptyState message="Acknowledged and resolved alerts are recorded here." />
        ) : (
          <ul className="space-y-2 text-sm">
            {log
              .slice()
              .reverse()
              .map((e, i) => (
                <li key={`${e.alertId}-${e.at}-${i}`} className="rounded border border-border px-3 py-2">
                  <p className="font-mono text-xs text-muted">
                    {e.action} · {new Date(e.at).toLocaleTimeString('en-GB', { hour12: false })}
                  </p>
                  <p>{e.message}</p>
                  {e.note ? <p className="text-xs text-muted">{e.note}</p> : null}
                </li>
              ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
