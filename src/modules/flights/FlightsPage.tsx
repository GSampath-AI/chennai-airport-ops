import { useMemo, useState } from 'react';
import { Panel } from '@/components/Panel';
import { GanttChart } from '@/components/GanttChart';
import { computeOtp } from '@/core/flights/otp';
import { movementsInHour } from '@/core/overview/metrics';
import { gateGanttBlocks, ganttWindow, runwayGanttBlocks } from '@/core/flights/gantt';
import { useFlightsStore, useSimClockStore, useUiStore } from '@/core/store';
import { FidsBoard } from './FidsBoard';
import { OtpKpis } from './OtpKpis';

type Tab = 'boards' | 'runway' | 'gates' | 'otp';

export function FlightsPage() {
  const [tab, setTab] = useState<Tab>('boards');
  const flights = useFlightsStore((s) => s.flights);
  const selectedFlightId = useFlightsStore((s) => s.selectedFlightId);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const simTime = useSimClockStore((s) => s.simTime);
  const simTimeMs = simTime.getTime();

  const selectFlight = (id: string) => {
    setSelectedFlightId(id);
    setSelectedObjectMeta(null);
    const f = flights.find((x) => x.id === id);
    if (f?.standId) setSelectedObjectName(f.standId);
  };

  const arrivals = useMemo(
    () =>
      flights
        .filter((f) => f.direction === 'arrival')
        .sort((a, b) => Date.parse(a.eta ?? a.sta ?? '') - Date.parse(b.eta ?? b.sta ?? ''))
        .slice(0, 60),
    [flights],
  );
  const departures = useMemo(
    () =>
      flights
        .filter((f) => f.direction === 'departure')
        .sort((a, b) => Date.parse(a.etd ?? a.std ?? '') - Date.parse(b.etd ?? b.std ?? ''))
        .slice(0, 60),
    [flights],
  );

  const runwayBlocks = useMemo(() => runwayGanttBlocks(flights), [flights]);
  const gateBlocks = useMemo(() => gateGanttBlocks(flights), [flights]);
  const rWin = ganttWindow(runwayBlocks, simTimeMs);
  const gWin = ganttWindow(gateBlocks, simTimeMs);
  const runwayLanes = useMemo(
    () => [...new Set(runwayBlocks.map((b) => b.lane))].sort(),
    [runwayBlocks],
  );
  const gateLanes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of gateBlocks) counts.set(b.lane, (counts.get(b.lane) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 18)
      .map(([lane]) => lane);
  }, [gateBlocks]);
  const otp = useMemo(() => computeOtp(flights), [flights]);
  const conflicts = gateBlocks.filter((b) => b.conflict).length;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden p-3">
      <div className="flex flex-wrap gap-1">
        {(
          [
            ['boards', 'FIDS boards'],
            ['runway', 'Runway timeline'],
            ['gates', 'Gate / stand Gantt'],
            ['otp', 'OTP & delays'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`min-h-tap rounded border px-3 text-xs ${
              tab === id ? 'border-accent bg-accent/20 text-ink' : 'border-border text-muted hover:bg-panel-2'
            }`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto self-center font-mono text-xs text-muted">
          {flights.length} flights · {movementsInHour(flights, simTimeMs)} mov/h
        </span>
        <button
          type="button"
          className="min-h-tap rounded border border-border px-3 text-xs text-muted hover:bg-panel-2"
          onClick={() => setActiveModule('scene3d')}
        >
          Open 3D
        </button>
      </div>

      {tab === 'boards' ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
          <Panel title="Arrivals" className="min-h-0">
            <FidsBoard
              title="Arrivals"
              flights={arrivals}
              selectedId={selectedFlightId}
              onSelect={selectFlight}
              placeKey="origin"
              timeKey="eta"
            />
          </Panel>
          <Panel title="Departures" className="min-h-0">
            <FidsBoard
              title="Departures"
              flights={departures}
              selectedId={selectedFlightId}
              onSelect={selectFlight}
              placeKey="destination"
              timeKey="etd"
            />
          </Panel>
        </div>
      ) : null}

      {tab === 'runway' ? (
        <Panel title="Runway usage" className="min-h-0 flex-1">
          <GanttChart
            title="Runway"
            blocks={runwayBlocks}
            lanes={runwayLanes}
            windowStart={rWin.startMs}
            windowEnd={rWin.endMs}
            simTimeMs={simTimeMs}
            selectedFlightId={selectedFlightId}
            onSelect={selectFlight}
          />
        </Panel>
      ) : null}

      {tab === 'gates' ? (
        <Panel
          title="Gate & stand allocation"
          className="min-h-0 flex-1"
          actions={
            conflicts > 0 ? (
              <span className="text-xs text-status-crit">{conflicts} conflict blocks</span>
            ) : (
              <span className="text-xs text-status-ok">No conflicts in view</span>
            )
          }
        >
          <GanttChart
            title="Gates"
            blocks={gateBlocks.filter((b) => gateLanes.includes(b.lane))}
            lanes={gateLanes}
            windowStart={gWin.startMs}
            windowEnd={gWin.endMs}
            simTimeMs={simTimeMs}
            selectedFlightId={selectedFlightId}
            onSelect={selectFlight}
          />
        </Panel>
      ) : null}

      {tab === 'otp' ? (
        <Panel title="On-time performance" className="min-h-0 flex-1 overflow-auto">
          <OtpKpis stats={otp} />
        </Panel>
      ) : null}
    </div>
  );
}
