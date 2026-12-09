interface EmptyStateProps {
  title?: string;
  message: string;
}

export function EmptyState({ title = 'Nothing here', message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-4 py-10 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}
