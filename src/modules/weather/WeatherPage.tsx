import { dataSource } from '@/core/data/dataSourceSingleton';
import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { KpiTile } from '@/components/KpiTile';
import { StatusBadge } from '@/components/StatusBadge';
import { useSimClockStore, useUiStore, useWeatherStore } from '@/core/store';

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
}

export function WeatherPage() {
  const series = useWeatherStore((s) => s.series);
  const now = useWeatherStore((s) => s.now);
  const simTime = useSimClockStore((s) => s.simTime);
  const requestCameraFocus = useUiStore((s) => s.requestCameraFocus);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const obs = now?.obs ?? null;

  const metar = obs
    ? `MAA ${clock(obs.time)}Z ${obs.windDirDeg.toString().padStart(3, '0')}${String(obs.windKt).padStart(2, '0')}KT ${Math.round(obs.visibilityM)} ${obs.conditions.toUpperCase()} ${Math.round(obs.tempC)}`
    : '—';

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile label="Active runway" value={now ? `RWY ${now.activeRunway}` : '—'} hint="Into wind" />
        <KpiTile
          label="Wind"
          value={obs ? `${obs.windDirDeg}° / ${obs.windKt} kt` : '—'}
        />
        <KpiTile label="Visibility" value={obs ? `${obs.visibilityM} m` : '—'} />
        <KpiTile label="Temp" value={obs ? `${obs.tempC}°C` : '—'} hint={obs?.conditions} />
      </div>

      <Panel
        title="METAR-style observation"
        actions={
          <button
            type="button"
            className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
            onClick={() => {
              const day = simTime.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
              dataSource.seek(new Date(`${day}T16:00:00+05:30`));
            }}
          >
            Seek 16:00
          </button>
        }
      >
        {!obs ? (
          <EmptyState message="Waiting for weather…" />
        ) : (
          <div className="space-y-3 text-sm">
            <p className="font-mono text-ink">{metar}</p>
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                label={obs.conditions}
                tone={now?.fog ? 'warn' : now?.rain ? 'warn' : 'ok'}
                icon={now?.rain ? '▲' : '●'}
              />
              <StatusBadge label={`Precip ${obs.precipMm} mm`} tone="neutral" />
              <StatusBadge label={`Active ${now?.activeRunway}`} tone="neutral" icon="→" />
            </div>
            <p className="text-xs text-muted">
              Wind direction selects the runway heading closest to the wind. Rain and fog show in the 3D view.
            </p>
            <button
              type="button"
              className="min-h-tap rounded border border-accent px-3 text-xs hover:bg-accent/20"
              onClick={() => {
                const preset =
                  now?.activeRunway === '12' || now?.activeRunway === '30' ? 'rwy_12_30' : 'rwy_07_25';
                requestCameraFocus({
                  presetId: preset,
                  objectName: preset === 'rwy_12_30' ? 'Runway_12_30' : 'Runway_07_25',
                  position: null,
                });
                setActiveModule('scene3d');
              }}
            >
              Show active runway
            </button>
          </div>
        )}
      </Panel>

      <Panel title="Hourly series">
        {series.length === 0 ? (
          <EmptyState message="No weather seed." />
        ) : (
          <ul className="space-y-1">
            {series.map((w) => {
              const active = obs?.time === w.time;
              return (
                <li
                  key={w.time}
                  className={`grid grid-cols-2 gap-2 rounded border px-3 py-2 text-sm md:grid-cols-4 ${
                    active ? 'border-accent bg-accent/10' : 'border-border bg-panel-2'
                  }`}
                >
                  <span className="font-mono text-muted">{clock(w.time)}</span>
                  <span>
                    {w.windDirDeg}°/{w.windKt} kt
                  </span>
                  <span>{w.conditions}</span>
                  <span className="font-mono">hint {w.activeRunwayHint}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
