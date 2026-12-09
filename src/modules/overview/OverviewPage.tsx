import { useMemo } from 'react';
import { KpiTile } from '@/components/KpiTile';
import { Panel } from '@/components/Panel';
import {
  bagsProcessedSeries,
  computeOverviewMetrics,
  dayStartMs,
  movementSeries,
  onTimeSeries,
  paxSeries,
  securityWaitSeries,
  simDayFromMs,
  stampLive,
} from '@/core/overview/metrics';
import { downloadBytes, downloadText, summaryToCsv, summaryToPdf } from '@/core/overview/exportSummary';
import {
  useAlertsStore,
  useBaggageStore,
  useSimClockStore,
  useTerminalStore,
  useFlightsStore,
  useWeatherStore,
} from '@/core/store';
import { Hotspots } from './Hotspots';

export function OverviewPage() {
  const flights = useFlightsStore((s) => s.flights);
  const occupancy = useTerminalStore((s) => s.occupancy);
  const history = useTerminalStore((s) => s.crowdHistory);
  const queues = useTerminalStore((s) => s.queueLive);
  const queuePoints = useTerminalStore((s) => s.queuePoints);
  const zones = useTerminalStore((s) => s.zones);
  const bags = useBaggageStore((s) => s.bags);
  const kpis = useBaggageStore((s) => s.kpis);
  const alerts = useAlertsStore((s) => s.alerts);
  const simTime = useSimClockStore((s) => s.simTime);
  const weather = useWeatherStore((s) => s.now);

  const simTimeMs = simTime.getTime();
  const simDay = simDayFromMs(simTimeMs);
  const start = dayStartMs(simDay);
  const bagsProcessed = kpis?.bagsProcessed ?? 0;

  const metrics = computeOverviewMetrics({
    flights,
    occupancy,
    queues,
    bagsProcessed,
    alerts,
    simTimeMs,
  });

  const scheduleKey = `${flights.length}:${flights[0]?.id ?? ''}:${zones.length}:${queuePoints.length}`;
  const trends = useMemo(() => {
    const movements = movementSeries(flights, start);
    const onTime = onTimeSeries(flights, start);
    const security = securityWaitSeries(queuePoints, zones, flights, start);
    return { movements, onTime, security };
    // scheduleKey is the stable stand-in so live status ticks do not rebuild the day series
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey, start]);

  const paxTrend = stampLive(paxSeries(history), start, simTimeMs, metrics.paxNow);
  const bagTrend = stampLive(bagsProcessedSeries(bags, start), start, simTimeMs, metrics.bagsProcessed);
  const moveTrend = stampLive(trends.movements, start, simTimeMs, metrics.movementsPerHour);
  const securityTrend = stampLive(trends.security, start, simTimeMs, metrics.avgSecurityWaitMin);

  const redZones = occupancy.filter((z) => z.level === 'red').length;
  const summary = {
    simDay,
    clock: simTime.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }),
    metrics,
    activeRunway: weather?.activeRunway ?? null,
    redZones,
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-auto p-3">
      <Panel
        title="Executive overview"
        actions={
          <div className="flex gap-1">
            <button
              type="button"
              className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
              onClick={() => downloadText(`maa-${simDay}-summary.csv`, summaryToCsv(summary), 'text/csv')}
            >
              CSV
            </button>
            <button
              type="button"
              className="min-h-tap rounded border border-border px-2 text-xs hover:bg-panel-2"
              onClick={() =>
                downloadBytes(`maa-${simDay}-summary.pdf`, summaryToPdf(summary), 'application/pdf')
              }
            >
              PDF
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          <KpiTile label="Flights today" value={String(metrics.flightsToday)} hint="Full schedule" />
          <KpiTile
            label="Movements / hour"
            value={String(metrics.movementsPerHour)}
            series={moveTrend}
            hint="This clock hour"
          />
          <KpiTile
            label="On-time %"
            value={`${metrics.onTimePct}%`}
            series={trends.onTime}
            hint="Same rule as Flights"
          />
          <KpiTile
            label="Pax in terminals"
            value={String(metrics.paxNow)}
            series={paxTrend}
            hint="Same sum as Terminal"
          />
          <KpiTile
            label="Avg security wait"
            value={`${metrics.avgSecurityWaitMin} min`}
            series={securityTrend}
            hint="Security lanes"
          />
          <KpiTile
            label="Bags processed"
            value={String(metrics.bagsProcessed)}
            series={bagTrend}
            hint="Same count as Baggage"
          />
          <KpiTile
            label="Open alerts"
            value={String(metrics.openAlerts)}
            hint="Unresolved"
          />
        </div>
      </Panel>
      <Hotspots zones={occupancy} alerts={alerts} />
    </div>
  );
}
