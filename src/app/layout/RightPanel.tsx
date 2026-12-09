import { Panel } from '@/components/Panel';
import { EmptyState } from '@/components/EmptyState';
import { StatusBadge } from '@/components/StatusBadge';
import { terminalTitle, type TerminalCode } from '@/core/data/modelIds';
import { flightForStand } from '@/core/flights/selection';
import { FlightDetails } from '@/modules/flights/FlightDetails';
import { ZoneCrowdList } from '@/modules/terminal/ZoneCrowdList';
import {
  useAircraftMotionStore,
  useFlightsStore,
  useSimClockStore,
  useUiStore,
} from '@/core/store';

export function RightPanel() {
  const selectedObjectMeta = useUiStore((s) => s.selectedObjectMeta);
  const focusedTerminal = useUiStore((s) => s.focusedTerminal);
  const focusedZoneId = useUiStore((s) => s.focusedZoneId);
  const setFocusedZoneId = useUiStore((s) => s.setFocusedZoneId);
  const setSelectedObjectName = useUiStore((s) => s.setSelectedObjectName);
  const setSelectedObjectMeta = useUiStore((s) => s.setSelectedObjectMeta);
  const setActiveModule = useUiStore((s) => s.setActiveModule);
  const selectedFlightId = useFlightsStore((s) => s.selectedFlightId);
  const setSelectedFlightId = useFlightsStore((s) => s.setSelectedFlightId);
  const flights = useFlightsStore((s) => s.flights);
  const aircraftList = useFlightsStore((s) => s.aircraft);
  const motions = useAircraftMotionStore((s) => s.motions);
  const simTime = useSimClockStore((s) => s.simTime);

  const flight = flights.find((f) => f.id === selectedFlightId) ?? null;
  const aircraft = flight
    ? (aircraftList.find((a) => a.id === flight.aircraftId) ?? null)
    : null;

  // Prefer flight details when a flight is selected
  const showFlight = Boolean(flight);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-border bg-panel">
      <Panel title="Details" className="h-full rounded-none border-0">
        {showFlight && flight ? (
          <FlightDetails
            flight={flight}
            aircraft={aircraft}
            simTimeMs={simTime.getTime()}
            onFocusStand={(standId) => {
              setSelectedObjectName(standId);
              setSelectedObjectMeta(null);
              setActiveModule('scene3d');
            }}
          />
        ) : focusedTerminal ? (
          <TerminalCrowdDetails
            terminal={focusedTerminal}
            activeZoneId={focusedZoneId}
            onSelect={(id) => setFocusedZoneId(focusedZoneId === id ? null : id)}
          />
        ) : selectedObjectMeta ? (
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-muted">Object</p>
              <p className="break-all font-mono text-base text-ink">{selectedObjectMeta.name}</p>
            </div>
            {selectedObjectMeta.type ? (
              <StatusBadge label={selectedObjectMeta.type} tone="neutral" />
            ) : null}
            <dl className="space-y-2 border-t border-border pt-2">
              {Object.entries(selectedObjectMeta.userData)
                .filter(([k]) => k !== 'type')
                .slice(0, 12)
                .map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-xs text-muted">{key}</dt>
                    <dd className="break-all font-mono text-xs text-ink">{formatValue(value)}</dd>
                  </div>
                ))}
            </dl>
            {selectedObjectMeta.name.startsWith('Stand_') ? (
              <StandFlightLink
                standName={selectedObjectMeta.name}
                flights={flights}
                motions={motions}
                onSelectFlight={(id) => {
                  setSelectedFlightId(id);
                  setSelectedObjectMeta(null);
                }}
              />
            ) : null}
          </div>
        ) : (
          <EmptyState message="Select a flight or click a 3D object (stand, gate, zone…)." />
        )}
      </Panel>
    </aside>
  );
}

function TerminalCrowdDetails({
  terminal,
  activeZoneId,
  onSelect,
}: {
  terminal: TerminalCode;
  activeZoneId: string | null;
  onSelect: (zoneId: string) => void;
}) {
  return (
    <div className="space-y-2 text-sm">
      <div>
        <p className="text-xs text-muted">Terminal crowd</p>
        <p className="font-medium text-ink">{terminalTitle(terminal)}</p>
      </div>
      <p className="text-xs text-muted">
        Coloured parts of the building match these zones. Select a row to emphasise that part.
      </p>
      <ZoneCrowdList terminal={terminal} activeZoneId={activeZoneId} onSelect={onSelect} />
    </div>
  );
}

function StandFlightLink({
  standName,
  flights,
  motions,
  onSelectFlight,
}: {
  standName: string;
  flights: ReturnType<typeof useFlightsStore.getState>['flights'];
  motions: ReturnType<typeof useAircraftMotionStore.getState>['motions'];
  onSelectFlight: (id: string) => void;
}) {
  const linked = flightForStand(flights, motions, standName);
  if (!linked) {
    return <p className="text-xs text-muted">No flight assigned to this stand right now.</p>;
  }
  return (
    <button
      type="button"
      className="min-h-tap w-full rounded border border-accent/40 bg-accent/10 px-3 text-xs hover:bg-accent/20"
      onClick={() => onSelectFlight(linked.id)}
    >
      Open flight {linked.flightNo}
    </button>
  );
}

function formatValue(value: unknown): string {
  if (value == null) return '—';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
