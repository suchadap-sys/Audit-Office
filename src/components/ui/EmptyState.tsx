import { FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  readonly title: string;
  readonly description: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly secondaryNote?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryNote,
}: EmptyStateProps) {
  return (
    <section
      aria-label={title}
      className="flex flex-col items-center justify-center rounded-lg border border-dashed border-beige-300 bg-cream-100/50 px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-beige-300 bg-cream-50 text-umber-600">
        <FolderOpen className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-ink-900">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-700">
        {description}
      </p>
      {secondaryNote ? (
        <p className="mt-2 text-xs text-ink-500">
          {secondaryNote}
        </p>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex min-h-[40px] items-center justify-center rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800 whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
}
