import {
  AuditSubmissionRecord,
  statusCodeToThaiLabel,
  SubmissionStatus,
} from '../../types/audit';
import { StatusLabel } from '../ui/StatusLabel';

interface ProgressSummaryProps {
  readonly submissions: readonly AuditSubmissionRecord[];
  readonly loading?: boolean;
}

const ORDERED_STATUSES: readonly SubmissionStatus[] = [
  SubmissionStatus.NotStarted,
  SubmissionStatus.InProgress,
  SubmissionStatus.DraftSaved,
  SubmissionStatus.Submitted,
];

export function ProgressSummary({
  submissions,
  loading = false,
}: ProgressSummaryProps) {
  const totalCount = submissions.length;

  const countsByStatus = ORDERED_STATUSES.map((status) => ({
    status,
    count: submissions.filter(
      (item) => statusCodeToThaiLabel(item.status) === status,
    ).length,
  }));

  return (
    <section aria-labelledby="summary-heading" className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2
          id="summary-heading"
          className="font-serif text-lg font-semibold text-ink-900"
        >
          ภาพรวมความคืบหน้าตามหัวข้อ
        </h2>
        <p className="text-xs text-ink-500">
          {loading
            ? 'กำลังโหลดสรุปสถานะจากฐานข้อมูล...'
            : 'ข้อมูลสถานะล่าสุดจากฐานข้อมูล Cloud Firestore'}
        </p>
      </div>

      <div className="grid grid-cols-2 divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        <div className="col-span-2 flex flex-col justify-between p-4 sm:col-span-1 sm:p-5">
          <span className="text-xs font-medium text-ink-500">
            หัวข้อในฐานข้อมูล
          </span>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-serif text-3xl font-semibold tabular-nums text-ink-900">
              {loading ? '—' : totalCount}
            </span>
            <span className="text-xs text-ink-500">หัวข้อ</span>
          </div>
        </div>

        {countsByStatus.map(({ status, count }) => (
          <div
            key={status}
            className="flex flex-col justify-between p-4 sm:p-5"
          >
            <div>
              <StatusLabel status={status} emphasis="subtle" />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-serif text-2xl font-semibold tabular-nums text-ink-900">
                {loading ? '—' : count}
              </span>
              <span className="text-xs text-ink-500">หัวข้อ</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
