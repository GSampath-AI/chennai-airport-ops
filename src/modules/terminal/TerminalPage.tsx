import { useMemo, useState } from 'react';
import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { KpiTile } from '@/components/KpiTile';
import { passengersNow } from '@/core/overview/metrics';
import { useTerminalStore, useUiStore } from '@/core/store';
import { CrowdHistoryChart } from './CrowdHistoryChart';
import { FloorPlanHeatmap } from './FloorPlanHeatmap';
import { HeatmapLegend } from './HeatmapLegend';

export function TerminalPage() {
  const occupancy = useTerminalStore((s) => s.occupancy);
  const history = useTerminalStore((s) => s.crowdHistory);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = occupancy.find((z) => z.zoneId === selectedId) ?? null;
  const redCount = occupancy.filter((z) => z.level === 'red').length;
  const totalPax = passengersNow(occupancy);
  const busiest = useMemo(
    () => [...occupancy].sort((a, b) => b.occupancyPct - a.occupancyPct)[0] ?? null,
    [occupancy],
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile label="Pax in terminals" value={String(totalPax)} />
        <KpiTile
          label="Red zones"
          value={String(redCount)}
          hint={redCount > 0 ? 'Over 85% capacity' : 'All clear'}
        />
        <KpiTile
          label="Busiest"
          value={busiest ? `${Math.round(busiest.occupancyPct)}%` : '—'}
          hint={busiest?.label}
        />
        <KpiTile label="Monitored zones" value={String(occupancy.length)} />
      </div>

      <Panel
        title="2D floor-plan heatmap"
        actions={
          <button
            type="button"
            className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
            onClick={() => setActiveModule('scene3d')}
          >
            View 3D heatmap
          </button>
        }
      >
        <div className="mb-3">
          <HeatmapLegend />
        </div>
        {occupancy.length === 0 ? (
          <EmptyState message="Waiting for crowd simulation…" />
        ) : (
          <FloorPlanHeatmap
            occupancy={occupancy}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              const z = occupancy.find((x) => x.zoneId === id);
              if (z) setSelectedObjectName(z.modelName);
            }}
          />
        )}
      </Panel>

      {selected ? (
        <Panel title="Zone detail">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-ink">{selected.label}</p>
            <StatusBadge
              label={selected.level.toUpperCase()}
              tone={selected.level === 'red' ? 'crit' : selected.level === 'amber' ? 'warn' : 'ok'}
              icon={selected.level === 'red' ? '!' : selected.level === 'amber' ? '▲' : '●'}
            />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">Headcount</dt>
              <dd className="font-mono">{selected.headcount}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Capacity</dt>
              <dd className="font-mono">{selected.capacity}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">+15 min forecast</dt>
              <dd className="font-mono">{selected.forecast15}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">+60 min forecast</dt>
              <dd className="font-mono">{selected.forecast60}</dd>
            </div>
          </dl>
          {selected.level === 'red' ? (
            <p className="mt-2 text-xs text-status-crit">
              Overcrowding threshold exceeded — consider lane opens / flow diversion.
            </p>
          ) : null}
        </Panel>
      ) : null}

      <Panel title="Headcount over the day">
        {history.length === 0 ? (
          <EmptyState message="No history yet." />
        ) : (
          <CrowdHistoryChart history={history} />
        )}
      </Panel>
    </div>
  );
}
