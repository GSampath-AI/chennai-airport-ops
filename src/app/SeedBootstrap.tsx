import { useEffect, type ReactNode } from 'react';
import { loadSeedBundle, SeedValidationError } from '@/core/data/loadSeed';
import { dataSource } from '@/core/data/dataSourceSingleton';
import type { Alert, Equipment, Flight, Aircraft, Staff, Vehicle, WeatherObs, Zone } from '@/core/schemas';
import type { WeatherNow } from '@/core/ops/weather';
import type { BaggageKpis, BagLive, BeltLive, BhsStage } from '@/core/sim/baggageModel';
import type { CrowdHistoryPoint, ZoneOccupancy } from '@/core/sim/crowdModel';
import type { QueueLive } from '@/core/sim/queueModel';
import {
  useAircraftMotionStore,
  useAlertsStore,
  useBaggageStore,
  useFlightsStore,
  useResourcesStore,
  useSimClockStore,
  useTerminalStore,
  useUiStore,
  useWeatherStore,
} from '@/core/store';

export function SeedBootstrap({ children }: { children: ReactNode }) {
  const setSeedLoading = useUiStore((s) => s.setSeedLoading);
  const setSeedError = useUiStore((s) => s.setSeedError);
  const setFlights = useFlightsStore((s) => s.setFlights);
  const setAircraft = useFlightsStore((s) => s.setAircraft);
  const setZones = useTerminalStore((s) => s.setZones);
  const setQueuePoints = useTerminalStore((s) => s.setQueuePoints);
  const setOccupancy = useTerminalStore((s) => s.setOccupancy);
  const setQueueLive = useTerminalStore((s) => s.setQueueLive);
  const setCrowdHistory = useTerminalStore((s) => s.setCrowdHistory);
  const setLiveBags = useBaggageStore((s) => s.setLive);
  const setAlerts = useAlertsStore((s) => s.setAlerts);
  const setResources = useResourcesStore((s) => s.setResources);
  const setWeather = useWeatherStore((s) => s.setWeather);
  const setSimTime = useSimClockStore((s) => s.setSimTime);
  const setMotions = useAircraftMotionStore((s) => s.setMotions);
  const setRunways = useAircraftMotionStore((s) => s.setRunways);
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const unsubs: Array<() => void> = [];

    async function boot() {
      setSeedLoading(true);
      setSeedError(null);
      try {
        const seed = await loadSeedBundle();
        if (cancelled) return;

        dataSource.setHooks({
          onSimTime: (t) => setSimTime(t),
          onAircraftMotion: (motions) => {
            setMotions(motions);
            const snap = dataSource.getSnapshot();
            if (snap) setRunways(snap.runways);
          },
        });

        dataSource.loadSeed(seed);
        setSimTime(new Date(`${seed.meta.simDay}T06:00:00+05:30`));
        setZones(seed.zones);
        setQueuePoints(seed.queuePoints);

        unsubs.push(
          dataSource.subscribe('flights', (p) => setFlights(p as Flight[])),
          dataSource.subscribe('aircraft', (p) => setAircraft(p as Aircraft[])),
          dataSource.subscribe('zones', (p) => {
            const payload = p as {
              zones: Zone[];
              occupancy: ZoneOccupancy[];
              history: CrowdHistoryPoint[];
            };
            if (payload.zones?.length) setZones(payload.zones);
            setOccupancy(payload.occupancy ?? []);
            setCrowdHistory(payload.history ?? []);
          }),
          dataSource.subscribe('queues', (p) => setQueueLive(p as QueueLive[])),
          dataSource.subscribe('bags', (p) => {
            const payload = p as {
              bags: BagLive[];
              belts: BeltLive[];
              bhs?: BhsStage[];
              kpis?: BaggageKpis | null;
            };
            setLiveBags({
              bags: payload.bags ?? [],
              belts: payload.belts ?? [],
              bhs: payload.bhs,
              kpis: payload.kpis,
            });
          }),
          dataSource.subscribe('alerts', (p) => setAlerts(p as Alert[])),
          dataSource.subscribe('resources', (p) => {
            const payload = p as { staff: Staff[]; vehicles: Vehicle[]; equipment: Equipment[] };
            setResources({
              staff: payload.staff ?? [],
              vehicles: payload.vehicles ?? [],
              equipment: payload.equipment ?? [],
            });
          }),
          dataSource.subscribe('weather', (p) => {
            const payload = p as { series: WeatherObs[]; now: WeatherNow | null };
            setWeather({ series: payload.series ?? [], now: payload.now ?? null });
          }),
        );

        dataSource.start();
        dataSource.setPlaying(true);
        useSimClockStore.getState().setPlaying(true);
        setSeedLoading(false);
      } catch (e: unknown) {
        if (cancelled) return;
        if (e instanceof SeedValidationError) {
          setSeedError(e.issues.join('\n'));
        } else {
          setSeedError(e instanceof Error ? e.message : 'Failed to load seed data');
        }
        setSeedLoading(false);
      }
    }

    void boot();
    return () => {
      cancelled = true;
      dataSource.stop();
      for (const u of unsubs) u();
    };
  }, [
    setAircraft,
    setAlerts,
    setLiveBags,
    setCrowdHistory,
    setFlights,
    setMotions,
    setOccupancy,
    setQueueLive,
    setQueuePoints,
    setResources,
    setRunways,
    setSeedError,
    setSeedLoading,
    setSimTime,
    setWeather,
    setZones,
  ]);

  return children;
}
