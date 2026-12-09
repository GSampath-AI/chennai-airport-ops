import { dataSource } from '@/core/data/dataSourceSingleton';
import { useAlertsStore, useSimClockStore, useUiStore, useWeatherStore } from '@/core/store';
import { t } from '@/i18n';

export function TopBar() {
  const simTime = useSimClockStore((s) => s.simTime);
  const playing = useSimClockStore((s) => s.playing);
  const speed = useSimClockStore((s) => s.speed);
  const setPlaying = useSimClockStore((s) => s.setPlaying);
  const setSpeed = useSimClockStore((s) => s.setSpeed);
  const alerts = useAlertsStore((s) => s.alerts);
  const openCount = alerts.filter((a) => !a.resolved).length;
  const critical = alerts.filter((a) => a.severity === 'Critical' && !a.resolved).length;
  const weather = useWeatherStore((s) => s.now);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const locale = useUiStore((s) => s.locale);

  const timeLabel = simTime.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: 'short',
  });

  return (
    <header className="flex min-h-tap items-center gap-3 border-b border-border bg-panel px-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold tracking-wide text-ink">
          {t(locale, 'appName')} · {t(locale, 'airportName')}
        </p>
        <p className="truncate text-xs text-muted">{t(locale, 'subtitle')}</p>
      </div>
      <div className="flex items-center gap-2 font-mono text-sm tabular-nums text-ink">
        <span className="hidden sm:inline text-muted">IST</span>
        <span>{timeLabel}</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="min-h-tap min-w-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
          onClick={() => {
            const next = !playing;
            setPlaying(next);
            dataSource.setPlaying(next);
          }}
          aria-label={playing ? t(locale, 'clock.pause') : t(locale, 'clock.play')}
        >
          {playing ? t(locale, 'clock.pauseShort') : t(locale, 'clock.playShort')}
        </button>
        {[1, 2, 5, 10, 60].map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={speed === s}
            aria-label={`${s}×`}
            className={`min-h-tap min-w-tap rounded border px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              speed === s ? 'border-accent bg-accent/20 text-ink' : 'border-border hover:bg-panel-2'
            }`}
            onClick={() => {
              setSpeed(s);
              dataSource.setSpeed(s);
            }}
          >
            {s}×
          </button>
        ))}
        <button
          type="button"
          className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
          title={t(locale, 'clock.jump0900')}
          aria-label={t(locale, 'clock.jump0900')}
          onClick={() => {
            const day = simTime.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
            const t = new Date(`${day}T09:00:00+05:30`);
            dataSource.seek(t);
          }}
        >
          09:00
        </button>
      </div>
      <button
        type="button"
        className="hidden min-h-tap items-center gap-1 rounded border border-border px-2 text-xs hover:bg-panel-2 sm:flex"
        title={t(locale, 'clock.openWeather')}
        aria-label={t(locale, 'clock.openWeather')}
        onClick={() => setActiveModule('weather')}
      >
        <span className="text-muted">RWY</span>
        <span className="font-mono">{weather?.activeRunway ?? '—'}</span>
        <span className="text-muted">{weather?.obs ? `${weather.obs.windKt}kt` : ''}</span>
      </button>
      <button
        type="button"
        className="flex min-h-tap items-center gap-1 rounded border border-border px-2 text-xs hover:bg-panel-2"
        title={t(locale, 'clock.openAlerts')}
        aria-label={t(locale, 'clock.openAlerts')}
        onClick={() => setActiveModule('alerts')}
      >
        <span className="text-muted">{t(locale, 'clock.alerts')}</span>
        <span className={`font-mono font-semibold ${critical > 0 ? 'text-status-crit' : 'text-status-warn'}`}>
          {openCount}
        </span>
      </button>
    </header>
  );
}
