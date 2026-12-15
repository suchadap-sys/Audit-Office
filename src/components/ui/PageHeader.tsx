import React from 'react';

interface PageHeaderProps {
  readonly eyebrow?: string;
  readonly title: string;
  readonly description: string;
  readonly metaNote?: string;
  readonly actionSlot?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  metaNote,
  actionSlot,
}: PageHeaderProps) {
  return (
    <header className="border-b border-beige-300 pb-6 md:pb-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl space-y-2.5">
          {eyebrow ? (
            <p className="text-xs font-medium tracking-wide text-umber-600">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-serif text-2xl font-semibold leading-snug text-ink-900 sm:text-3xl lg:text-[2rem]">
            {title}
          </h1>
          <p className="text-[15px] leading-relaxed text-ink-700">
            {description}
          </p>
          {metaNote ? (
            <p className="pt-0.5 text-xs text-ink-500">
              {metaNote}
            </p>
          ) : null}
        </div>
        {actionSlot ? (
          <div className="shrink-0">{actionSlot}</div>
        ) : null}
      </div>
    </header>
  );
}
