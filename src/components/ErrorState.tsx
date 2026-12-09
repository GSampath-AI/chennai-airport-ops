interface ErrorStateProps {
  title?: string;
  message: string;
  details?: string[];
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  details,
}: ErrorStateProps) {
  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-status-crit/40 bg-status-crit/10 p-4"
      role="alert"
    >
      <p className="text-sm font-semibold text-status-crit">{title}</p>
      <p className="text-sm text-ink">{message}</p>
      {details && details.length > 0 ? (
        <ul className="mt-1 list-disc space-y-1 pl-5 font-mono text-xs text-muted">
          {details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
