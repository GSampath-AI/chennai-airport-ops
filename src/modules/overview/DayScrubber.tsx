import { dataSource } from '@/core/data/dataSourceSingleton';
import { useSimClockStore } from '@/core/store';
import { simDayFromMs } from '@/core/overview/metrics';

const START_H = 5;
const END_H = 23;

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  });
}

/** Scrub the simulation across the ops day. Seeking is deterministic. */
export function DayScrubber() {
  const simTime = useSimClockStore((s) => s.simTime);
  const now = simTime.getTime();
  const day = simDayFromMs(now);
  const start = Date.parse(`${day}T0${START_H}:00:00+05:30`);
  const end = Date.parse(`${day}T${END_H}:00:00+05:30`);
  const value = Math.min(end, Math.max(start, now));

  return (
    <div className="flex items-center gap-2 border-b border-border bg-panel px-3 py-1">
      <span className="font-mono text-[10px] text-muted">05:00</span>
      <input
        type="range"
        className="min-h-tap w-full"
        min={start}
        max={end}
        step={60_000}
        value={value}
        aria-label="Simulation day scrubber"
        aria-valuetext={clock(value)}
        onChange={(e) => dataSource.seek(new Date(Number(e.target.value)))}
      />
      <span className="font-mono text-[10px] text-muted">23:00</span>
      <span className="hidden font-mono text-xs text-ink sm:inline">{clock(value)}</span>
    </div>
  );
}
