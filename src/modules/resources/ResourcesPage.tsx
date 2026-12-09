import { useMemo } from 'react';
import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { KpiTile } from '@/components/KpiTile';
import { summarizeStaff } from '@/core/ops/resourcesSummary';
import { useResourcesStore, useUiStore } from '@/core/store';

function equipTone(status: string): 'ok' | 'warn' | 'crit' | 'neutral' {
  if (status === 'Up') return 'ok';
  if (status === 'Down') return 'crit';
  if (status === 'Maintenance') return 'warn';
  return 'neutral';
}

export function ResourcesPage() {
  const staff = useResourcesStore((s) => s.staff);
  const vehicles = useResourcesStore((s) => s.vehicles);
  const equipment = useResourcesStore((s) => s.equipment);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const requestCameraFocus = useUiStore((s) => s.requestCameraFocus);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);

  const groups = useMemo(() => summarizeStaff(staff), [staff]);
  const onDuty = staff.filter((s) => s.onDuty).length;
  const down = equipment.filter((e) => e.status === 'Down').length;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile label="Staff on duty" value={`${onDuty}/${staff.length || '—'}`} />
        <KpiTile label="Vehicles" value={String(vehicles.length)} />
        <KpiTile label="Equipment down" value={String(down)} hint="Includes seed faults" />
        <KpiTile label="Equipment items" value={String(equipment.length)} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title="Staff by area and role">
          {groups.length === 0 ? (
            <EmptyState message="Waiting for staff seed…" />
          ) : (
            <ul className="max-h-80 space-y-1 overflow-auto">
              {groups.map((g) => (
                <li
                  key={`${g.area}-${g.role}`}
                  className="flex items-center justify-between rounded border border-border bg-panel-2 px-3 py-2 text-sm"
                >
                  <span>
                    {g.area} · {g.role}
                  </span>
                  <span className="font-mono text-xs">
                    {g.onDuty}/{g.total}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Equipment">
          {equipment.length === 0 ? (
            <EmptyState message="No equipment loaded." />
          ) : (
            <ul className="max-h-80 space-y-1 overflow-auto">
              {equipment.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-panel-2 px-3 py-2 text-sm"
                >
                  <div>
                    <p>{e.label}</p>
                    <p className="font-mono text-xs text-muted">
                      {e.kind}
                      {e.terminal ? ` · ${e.terminal}` : ''}
                    </p>
                  </div>
                  <StatusBadge
                    label={e.status}
                    tone={equipTone(e.status)}
                    icon={e.status === 'Down' ? '!' : e.status === 'Maintenance' ? '▲' : '●'}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Ground vehicles">
        {vehicles.length === 0 ? (
          <EmptyState message="No vehicles loaded." />
        ) : (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {vehicles.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between gap-2 rounded border border-border bg-panel-2 px-3 py-2 text-sm"
              >
                <div>
                  <p className="capitalize">{v.label}</p>
                  <p className="font-mono text-xs text-muted">{v.kind}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    label={v.status}
                    tone={v.status === 'Maintenance' ? 'warn' : v.status === 'Busy' ? 'ok' : 'neutral'}
                  />
                  <button
                    type="button"
                    className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel"
                    onClick={() => {
                      setSelectedObjectName(v.id);
                      requestCameraFocus({
                        presetId: null,
                        objectName: null,
                        position: v.position,
                      });
                      setActiveModule('scene3d');
                    }}
                  >
                    Map
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
