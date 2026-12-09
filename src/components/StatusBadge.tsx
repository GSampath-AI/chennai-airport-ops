import clsx from 'clsx';

type Tone = 'ok' | 'warn' | 'crit' | 'neutral';

const toneClass: Record<Tone, string> = {
  ok: 'bg-status-ok/15 text-status-ok border-status-ok/40',
  warn: 'bg-status-warn/15 text-status-warn border-status-warn/40',
  crit: 'bg-status-crit/15 text-status-crit border-status-crit/40',
  neutral: 'bg-panel-2 text-muted border-border',
};

interface StatusBadgeProps {
  label: string;
  tone?: Tone;
  icon?: string;
}

/** Colour is never the only signal — always shows text (+ optional icon). */
export function StatusBadge({ label, tone = 'neutral', icon }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex min-h-tap items-center gap-1 rounded border px-2 text-xs font-medium',
        toneClass[tone],
      )}
    >
      {icon ? <span aria-hidden>{icon}</span> : null}
      {label}
    </span>
  );
}
