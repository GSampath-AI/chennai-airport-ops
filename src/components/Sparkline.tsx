interface SparklineProps {
  values: number[];
}

/** Compact trend line. Colour is not the only signal — the tile still shows the number. */
export function Sparkline({ values }: SparklineProps) {
  const usable = values.filter((n) => Number.isFinite(n));
  if (usable.length < 2) return null;
  const max = Math.max(...usable, 1);
  const min = Math.min(...usable, 0);
  const span = Math.max(1, max - min);
  const w = 120;
  const h = 28;
  const step = w / Math.max(1, usable.length - 1);
  const points = usable
    .map((v, i) => {
      const x = i * step;
      const y = h - ((v - min) / span) * (h - 2) - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="mt-1 h-7 w-full"
      role="img"
      aria-label={`Trend ${usable.map((v) => v).join(', ')}`}
    >
      <polyline fill="none" stroke="currentColor" strokeWidth="1.5" points={points} className="text-accent" />
    </svg>
  );
}
