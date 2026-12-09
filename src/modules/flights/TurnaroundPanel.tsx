import clsx from 'clsx';
import type { TurnaroundStep } from '@/core/flights/turnaround';
import type { Flight } from '@/core/schemas';

interface TurnaroundPanelProps {
  flight: Flight | null;
  steps: TurnaroundStep[];
}

export function TurnaroundPanel({ flight, steps }: TurnaroundPanelProps) {
  if (!flight) {
    return <p className="text-sm text-muted">Select a flight to view turnaround.</p>;
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="font-mono text-lg text-ink">{flight.flightNo}</p>
        <p className="text-xs text-muted">
          {flight.standId ?? 'No stand'} · delay {flight.delayMinutes} min
        </p>
      </div>
      <ul className="space-y-2">
        {steps.map((step) => (
          <li key={step.id}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className={clsx(step.late ? 'text-status-warn' : 'text-ink')}>
                {step.label}
                {step.late ? ' · late' : ''}
              </span>
              <span className="font-mono text-muted">{Math.round(step.progress * 100)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-surface">
              <div
                className={clsx(
                  'h-full rounded transition-[width]',
                  step.late ? 'bg-status-warn' : step.progress >= 1 ? 'bg-status-ok' : 'bg-accent',
                )}
                style={{ width: `${Math.round(step.progress * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
