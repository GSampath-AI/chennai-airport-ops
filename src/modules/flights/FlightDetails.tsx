import { StatusBadge } from '@/components/StatusBadge';
import { formatSimTime, statusTone } from '@/core/flights/statusTone';
import { turnaroundForFlight } from '@/core/flights/turnaround';
import type { Flight, Aircraft } from '@/core/schemas';
import { TurnaroundPanel } from './TurnaroundPanel';

interface FlightDetailsProps {
  flight: Flight;
  aircraft: Aircraft | null;
  simTimeMs: number;
  onFocusStand?: (standId: string) => void;
}

export function FlightDetails({ flight, aircraft, simTimeMs, onFocusStand }: FlightDetailsProps) {
  const steps = turnaroundForFlight(flight, simTimeMs);

  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="text-xs text-muted">Flight</p>
        <p className="font-mono text-xl text-ink">{flight.flightNo}</p>
        <p className="text-muted">
          {flight.airlineName} · {flight.terminal}
        </p>
      </div>
      <StatusBadge label={flight.status} tone={statusTone(flight.status)} />
      <dl className="grid grid-cols-2 gap-2">
        <div>
          <dt className="text-xs text-muted">Route</dt>
          <dd>
            {flight.origin} → {flight.destination}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Pax / bags</dt>
          <dd className="font-mono">
            {flight.passengerCount} / {flight.bagCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">STA / STD</dt>
          <dd className="font-mono">
            {formatSimTime(flight.sta)} / {formatSimTime(flight.std)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">ETA / ETD</dt>
          <dd className="font-mono">
            {formatSimTime(flight.eta)} / {formatSimTime(flight.etd)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Gate</dt>
          <dd className="font-mono">{flight.gateId ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Stand</dt>
          <dd className="font-mono">{flight.standId ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Delay</dt>
          <dd className="font-mono">
            {flight.delayMinutes} min{flight.delayCause ? ` · ${flight.delayCause}` : ''}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Aircraft</dt>
          <dd className="font-mono">
            {aircraft ? `${aircraft.type} · ${aircraft.registration}` : flight.aircraftId}
          </dd>
        </div>
      </dl>
      {flight.standId ? (
        <button
          type="button"
          className="min-h-tap w-full rounded border border-border px-3 text-xs hover:bg-panel-2"
          onClick={() => onFocusStand?.(flight.standId!)}
        >
          Highlight stand in 3D
        </button>
      ) : null}
      <div className="border-t border-border pt-3">
        <p className="mb-2 text-xs uppercase tracking-wider text-muted">Turnaround</p>
        <TurnaroundPanel flight={flight} steps={steps} />
      </div>
    </div>
  );
}
