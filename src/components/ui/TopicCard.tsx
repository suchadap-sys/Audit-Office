import { ArrowRight } from 'lucide-react';
import {
  AuditCategoryId,
  AuditSubmissionRecord,
  statusCodeToThaiLabel,
} from '../../types/audit';
import { formatTimestampBE } from '../../utils/thaiDate';
import { StatusLabel } from './StatusLabel';

interface TopicCardProps {
  readonly submission: AuditSubmissionRecord;
  readonly orderLabel: string;
  readonly scopeNote: string;
  readonly timeframeNote?: string;
  readonly onOpen: (submission: AuditSubmissionRecord) => void;
  readonly layout?: 'row' | 'card';
}

function getMeetingYearsIndicator(
  submission: AuditSubmissionRecord,
): string | null {
  if (submission.categoryId !== AuditCategoryId.MeetingMinutes) {
    return null;
  }

  const years = Array.from(
    new Set(
      submission.links
        .map((l) => l.yearBE)
        .filter((yr) => Number.isFinite(yr) && yr >= 2500),
    ),
  ).sort((a, b) => a - b);

  if (years.length === 0) {
    return 'ครอบคลุมปี พ.ศ. ที่บันทึก: ยังไม่ได้ระบุปี พ.ศ.';
  }

  return `ครอบคลุมปี พ.ศ. ที่บันทึก: ${years.join(', ')}`;
}

export function TopicCard({
  submission,
  orderLabel,
  scopeNote,
  timeframeNote,
  onOpen,
  layout = 'row',
}: TopicCardProps) {
  const statusLabel = statusCodeToThaiLabel(submission.status);
  const formattedDate = formatTimestampBE(submission.updatedAt, {
    variant: 'short',
  });
  const fileCount = submission.fileReferences.length;
  const linkCount = submission.links.length;
  const itemSummary = `ไฟล์แนบ ${fileCount} รายการ · ลิงก์ ${linkCount} รายการ`;
  const meetingYearsNote = getMeetingYearsIndicator(submission);

  if (layout === 'card') {
    return (
      <article className="rounded-lg border border-beige-300 bg-[#FCFBF8] transition-colors duration-150 hover:border-umber-500/60">
        <button
          type="button"
          onClick={() => onOpen(submission)}
          className="flex min-h-[44px] w-full flex-col gap-3 p-4 text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-xs tabular-nums text-umber-600">
                  {orderLabel}.
                </span>
                <h3 className="font-serif text-base font-semibold text-ink-900">
                  {submission.categoryTitleTh}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-ink-700">
                {scopeNote}
              </p>
              {meetingYearsNote ? (
                <p className="text-xs font-medium text-umber-600 tabular-nums">
                  {meetingYearsNote}
                </p>
              ) : null}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-olive-700 whitespace-nowrap">
              <span>เปิดรายการ</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-200 pt-3">
            <StatusLabel status={statusLabel} />
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-500 tabular-nums">
              <span>{itemSummary}</span>
              <span aria-hidden="true">·</span>
              <span>
                {timeframeNote ? `${timeframeNote} · ` : ''}
                อัปเดต: {formattedDate}
              </span>
            </div>
          </div>
        </button>
      </article>
    );
  }

  return (
    <tr className="border-b border-beige-200 transition-colors duration-150 last:border-b-0 hover:bg-cream-100/50">
      <td className="py-4 pl-4 pr-3 align-top font-mono text-xs tabular-nums text-umber-600">
        {orderLabel}
      </td>
      <td className="px-3 py-4 align-top">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onOpen(submission)}
            className="text-left font-serif text-[15px] font-semibold text-ink-900 underline-offset-4 hover:text-olive-800 hover:underline focus-visible:rounded"
          >
            {submission.categoryTitleTh}
          </button>
          <p className="text-xs leading-relaxed text-ink-500">
            {scopeNote}
            {timeframeNote ? ` · ${timeframeNote}` : ''}
          </p>
          {meetingYearsNote ? (
            <p className="text-xs font-medium text-umber-600 tabular-nums">
              {meetingYearsNote}
            </p>
          ) : null}
        </div>
      </td>
      <td className="px-3 py-4 align-top">
        <StatusLabel status={statusLabel} />
      </td>
      <td className="px-3 py-4 align-top text-xs text-ink-700 tabular-nums whitespace-nowrap">
        {formattedDate}
      </td>
      <td className="px-3 py-4 align-top text-right text-xs text-ink-700 tabular-nums whitespace-nowrap">
        {itemSummary}
      </td>
      <td className="py-4 pl-3 pr-4 text-right align-top">
        <button
          type="button"
          onClick={() => onOpen(submission)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 transition-colors duration-150 hover:border-olive-700 hover:text-olive-800 whitespace-nowrap shrink-0"
        >
          <span>เปิดรายการ →</span>
        </button>
      </td>
    </tr>
  );
}
