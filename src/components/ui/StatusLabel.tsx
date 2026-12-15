import { Bookmark, CheckCircle2, CircleDashed, PencilLine } from 'lucide-react';
import { SubmissionStatus } from '../../types/audit';

interface StatusLabelProps {
  readonly status: SubmissionStatus;
  readonly emphasis?: 'default' | 'subtle';
}

interface StatusVisualStyle {
  readonly textClass: string;
  readonly surfaceClass: string;
  readonly borderClass: string;
  readonly iconColorClass: string;
  readonly Icon: typeof CircleDashed;
}

const STATUS_STYLE_MAP: Record<SubmissionStatus, StatusVisualStyle> = {
  [SubmissionStatus.NotStarted]: {
    textClass: 'text-ink-700',
    surfaceClass: 'bg-cream-100',
    borderClass: 'border-beige-300',
    iconColorClass: 'text-ink-500',
    Icon: CircleDashed,
  },
  [SubmissionStatus.InProgress]: {
    textClass: 'text-umber-600',
    surfaceClass: 'bg-[#F5EDE3]',
    borderClass: 'border-[#DFCBB4]',
    iconColorClass: 'text-umber-600',
    Icon: PencilLine,
  },
  [SubmissionStatus.DraftSaved]: {
    textClass: 'text-[#5A4B32]',
    surfaceClass: 'bg-[#F3EEDF]',
    borderClass: 'border-[#D9CEB4]',
    iconColorClass: 'text-umber-500',
    Icon: Bookmark,
  },
  [SubmissionStatus.Submitted]: {
    textClass: 'text-olive-800',
    surfaceClass: 'bg-[#EBF0E5]',
    borderClass: 'border-[#C5D1B8]',
    iconColorClass: 'text-olive-700',
    Icon: CheckCircle2,
  },
};

export function StatusLabel({ status, emphasis = 'default' }: StatusLabelProps) {
  const style = STATUS_STYLE_MAP[status];
  const IconComponent = style.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium ${
        emphasis === 'subtle'
          ? 'border-transparent bg-transparent px-0 py-0'
          : `${style.surfaceClass} ${style.borderClass}`
      } ${style.textClass}`}
    >
      <IconComponent
        className={`h-3.5 w-3.5 shrink-0 ${style.iconColorClass}`}
        aria-hidden="true"
      />
      <span>{status}</span>
    </span>
  );
}
