import type { ReactNode } from 'react';
import clsx from 'clsx';

interface PanelProps {
  title: string;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}

export function Panel({ title, children, className, actions }: PanelProps) {
  return (
    <section
      className={clsx(
        'flex min-h-0 flex-col rounded-lg border border-border bg-panel',
        className,
      )}
    >
      <header className="flex min-h-tap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <h2 className="text-sm font-semibold tracking-wide text-ink">{title}</h2>
        {actions}
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-3">{children}</div>
    </section>
  );
}
