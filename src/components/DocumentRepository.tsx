import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  Link2,
  Loader2,
  PencilLine,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { DEFAULT_AUDIT_CATEGORIES } from '../services/firestoreService';
import {
  AuditCategoryId,
  AuditLogRecord,
  AuditSubmissionRecord,
  statusCodeToThaiLabel,
  SubmissionStatus,
  SubmissionStatusCode,
  UserRole,
} from '../types/audit';
import { formatTimestampBE } from '../utils/thaiDate';
import { EmptyState } from './ui/EmptyState';
import { PageHeader } from './ui/PageHeader';
import { StatusLabel } from './ui/StatusLabel';

interface DocumentRepositoryProps {
  readonly submissions: readonly AuditSubmissionRecord[];
  readonly auditLogs: readonly AuditLogRecord[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly currentRole: UserRole;
  readonly onRefresh: () => Promise<void>;
  readonly onOpenCategory: (categoryId: AuditCategoryId) => void;
}

interface RepositoryItem {
  readonly key: string;
  readonly kind: 'file' | 'link';
  readonly title: string;
  readonly url: string;
  readonly itemNotes: string;
  readonly yearBE: number | null;
  readonly submission: AuditSubmissionRecord;
}

type RepositoryTab = 'repository' | 'history';
type CategoryFilter = 'all' | AuditCategoryId;
type StatusFilter = 'all' | SubmissionStatusCode;

const BASE_YEARS_BE: readonly number[] = [
  2569, 2568, 2567, 2566, 2565, 2564, 2563, 2570,
];

function extractYearBEFromText(text: string): number | null {
  const match = text.match(/25[5-7]\d/);
  return match ? Number(match[0]) : null;
}

function getGoogleDriveDownloadUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed.includes('drive.google.com')) return null;

  const filePathMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (filePathMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${filePathMatch[1]}`;
  }

  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${queryIdMatch[1]}`;
  }

  return null;
}

export function DocumentRepository({
  submissions,
  auditLogs,
  loading,
  error,
  currentRole,
  onRefresh,
  onOpenCategory,
}: DocumentRepositoryProps) {
  const isAuditee = currentRole === UserRole.Auditee;

  const [activeTab, setActiveTab] = useState<RepositoryTab>('repository');
  const [keyword, setKeyword] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [inspectedSubmission, setInspectedSubmission] =
    useState<AuditSubmissionRecord | null>(null);

  const allItems = useMemo<RepositoryItem[]>(() => {
    const flattened: RepositoryItem[] = [];

    for (const submission of submissions) {
      for (const file of submission.fileReferences) {
        flattened.push({
          key: `${submission.categoryId}-file-${file.id}`,
          kind: 'file',
          title: file.fileName,
          url: file.fileUrl,
          itemNotes: file.notes,
          yearBE:
            extractYearBEFromText(`${file.fileName} ${file.notes}`) ?? null,
          submission,
        });
      }

      for (const link of submission.links) {
        flattened.push({
          key: `${submission.categoryId}-link-${link.id}`,
          kind: 'link',
          title: link.title,
          url: link.url,
          itemNotes: '',
          yearBE: link.yearBE,
          submission,
        });
      }
    }

    return flattened;
  }, [submissions]);

  const availableYears = useMemo(() => {
    const yearSet = new Set<number>(BASE_YEARS_BE);
    for (const item of allItems) {
      if (item.yearBE !== null) {
        yearSet.add(item.yearBE);
      }
    }
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const selectedYear = yearFilter === 'all' ? null : Number(yearFilter);

    return allItems.filter((item) => {
      if (
        categoryFilter !== 'all' &&
        item.submission.categoryId !== categoryFilter
      ) {
        return false;
      }

      if (statusFilter !== 'all' && item.submission.status !== statusFilter) {
        return false;
      }

      if (selectedYear !== null && item.yearBE !== selectedYear) {
        return false;
      }

      if (q.length > 0) {
        const haystack = [
          item.title,
          item.itemNotes,
          item.submission.categoryTitleTh,
          item.submission.description,
          item.submission.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [allItems, keyword, categoryFilter, yearFilter, statusFilter]);

  const groupedByCategory = useMemo(() => {
    return DEFAULT_AUDIT_CATEGORIES.map((meta) => {
      const submission = submissions.find(
        (s) => s.categoryId === meta.categoryId,
      );
      const items = filteredItems.filter(
        (item) => item.submission.categoryId === meta.categoryId,
      );
      return {
        meta,
        submission,
        items,
      };
    }).filter((group) => group.items.length > 0);
  }, [submissions, filteredItems]);

  const chronologicalSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      const aMs = a.updatedAt?.toMillis() ?? 0;
      const bMs = b.updatedAt?.toMillis() ?? 0;
      return bMs - aMs;
    });
  }, [submissions]);

  const hasActiveFilters =
    keyword.trim().length > 0 ||
    categoryFilter !== 'all' ||
    yearFilter !== 'all' ||
    statusFilter !== 'all';

  const handleClearFilters = () => {
    setKeyword('');
    setCategoryFilter('all');
    setYearFilter('all');
    setStatusFilter('all');
  };

  const handleCopyLink = async (url: string) => {
    if (!url.trim()) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopyToast('คัดลอกลิงก์เรียบร้อยแล้ว');
      window.setTimeout(() => {
        setCopyToast(null);
      }, 2400);
    } catch {
      setCopyToast('ไม่สามารถคัดลอกลิงก์ได้');
      window.setTimeout(() => {
        setCopyToast(null);
      }, 2400);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="คลังเอกสารตรวจสอบภายใน · Document Repository & Archive"
        title="คลังเอกสารทั้งหมดและประวัติการอัปเดต"
        description="ค้นหา กรอง และเปิดตรวจสอบไฟล์เอกสารจาก Google Drive และลิงก์ระบบที่จัดส่งในทั้ง 5 หมวดหมู่ รองรับการสืบค้นเอกสารย้อนหลังตั้งแต่ปี พ.ศ. 2563 ถึงปัจจุบัน"
        actionSlot={
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-beige-300 bg-[#FCFBF8] px-3.5 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-olive-700 hover:text-olive-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>รีเฟรชข้อมูล</span>
          </button>
        }
      />

      {/* Mode Switcher Tabs: Repository vs. History */}
      <div
        role="tablist"
        aria-label="มุมมองคลังเอกสาร"
        className="flex flex-wrap items-center gap-2 border-b border-beige-300 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'repository'}
          onClick={() => setActiveTab('repository')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'repository'
              ? 'border-olive-700 bg-olive-700 text-cream-50'
              : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500'
          }`}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>รายการเอกสารและลิงก์ทั้งหมด</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          onClick={() => setActiveTab('history')}
          className={`inline-flex min-h-[38px] items-center gap-2 rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            activeTab === 'history'
              ? 'border-olive-700 bg-olive-700 text-cream-50'
              : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500'
          }`}
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          <span>ประวัติการอัปเดตล่าสุด</span>
        </button>
      </div>

      {/* Copy Toast Notification */}
      {copyToast ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#C5D1B8] bg-[#EBF0E5] px-4 py-2.5 text-xs font-medium text-olive-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{copyToast}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 text-sm text-[#8C2D19]"
        >
          {error}
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 rounded-lg border border-beige-300 bg-[#FCFBF8] p-6 text-sm text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>กำลังโหลดข้อมูลคลังเอกสารจาก Cloud Firestore...</span>
        </div>
      ) : activeTab === 'history' ? (
        /* Historical / Audit Trail View */
        <div className="space-y-8">
          <section aria-labelledby="history-submissions-heading" className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2
                id="history-submissions-heading"
                className="font-serif text-lg font-semibold text-ink-900"
              >
                ประวัติการอัปเดตล่าสุดรายหมวดหมู่ (เรียงจากล่าสุด)
              </h2>
              <span className="text-xs text-ink-500 tabular-nums">
                ทั้งหมด {chronologicalSubmissions.length} หมวดหมู่
              </span>
            </div>

            {chronologicalSubmissions.length === 0 ? (
              <EmptyState
                title="ยังไม่มีข้อมูลประวัติการอัปเดต"
                description="เมื่อมีการสร้างหรือบันทึกข้อมูลในหมวดหมู่เอกสาร ประวัติการอัปเดตล่าสุดจะแสดงที่นี่"
              />
            ) : (
              <div className="divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
                {chronologicalSubmissions.map((sub) => (
                  <div
                    key={sub.categoryId}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="font-serif text-base font-semibold text-ink-900">
                          {sub.categoryTitleTh}
                        </h3>
                        <StatusLabel status={statusCodeToThaiLabel(sub.status)} />
                      </div>
                      <p className="text-xs text-ink-500 tabular-nums">
                        อัปเดตล่าสุด:{' '}
                        {formatTimestampBE(sub.updatedAt, {
                          includeTime: true,
                          variant: 'full',
                        })}{' '}
                        {sub.updatedBy ? `· โดย ${sub.updatedBy}` : ''}
                        {sub.submittedAt
                          ? ` · ส่งเมื่อ ${formatTimestampBE(sub.submittedAt, {
                              includeTime: true,
                            })}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setInspectedSubmission(sub)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>รายละเอียด</span>
                      </button>
                      {isAuditee ? (
                        <button
                          type="button"
                          onClick={() => onOpenCategory(sub.categoryId)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap"
                        >
                          <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>แก้ไขในหมวดหมู่นี้</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {auditLogs.length > 0 ? (
            <section aria-labelledby="history-logs-heading" className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="history-logs-heading"
                  className="font-serif text-lg font-semibold text-ink-900"
                >
                  บันทึกกิจกรรมในระบบ (audit_logs)
                </h2>
                <span className="text-xs text-ink-500 tabular-nums">
                  {auditLogs.length} รายการล่าสุด
                </span>
              </div>

              <div className="divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-ink-900">{log.action}</p>
                      <p className="text-ink-500">
                        หมวดหมู่: {log.categoryId} · โดย {log.performedBy}
                      </p>
                    </div>
                    <span className="text-ink-500 tabular-nums whitespace-nowrap">
                      {formatTimestampBE(log.timestamp, {
                        includeTime: true,
                        variant: 'short',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : (
        /* Repository View with Search & Multi-Criteria Filter Bar */
        <div className="space-y-6">
          {/* Search & Multi-Criteria Filters */}
          <section
            aria-label="ค้นหาและกรองเอกสาร"
            className="space-y-4 rounded-lg border border-beige-300 bg-[#FCFBF8] p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Keyword search */}
              <div className="md:col-span-5">
                <label
                  htmlFor="repo-search"
                  className="mb-1 block text-xs font-medium text-ink-700"
                >
                  ค้นหาเอกสาร
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
                    aria-hidden="true"
                  />
                  <input
                    id="repo-search"
                    type="search"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="ชื่อไฟล์, หัวข้อลิงก์, รายละเอียด หรือหมายเหตุ..."
                    className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500 focus:border-olive-700 focus:outline-none"
                  />
                </div>
              </div>

              {/* Category filter */}
              <div className="md:col-span-3">
                <label
                  htmlFor="repo-category"
                  className="mb-1 block text-xs font-medium text-ink-700"
                >
                  หมวดหมู่
                </label>
                <select
                  id="repo-category"
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CategoryFilter)
                  }
                  className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900"
                >
                  <option value="all">ทั้งหมด (5 หมวดหมู่)</option>
                  {DEFAULT_AUDIT_CATEGORIES.map((cat) => (
                    <option key={cat.categoryId} value={cat.categoryId}>
                      {cat.categoryTitleTh}
                    </option>
                  ))}
                </select>
              </div>

              {/* Buddhist Era Year filter */}
              <div className="md:col-span-2">
                <label
                  htmlFor="repo-year"
                  className="mb-1 block text-xs font-medium text-ink-700"
                >
                  ปี พ.ศ.
                </label>
                <select
                  id="repo-year"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm tabular-nums text-ink-900"
                >
                  <option value="all">ทั้งหมด</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      พ.ศ. {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status filter */}
              <div className="md:col-span-2">
                <label
                  htmlFor="repo-status"
                  className="mb-1 block text-xs font-medium text-ink-700"
                >
                  สถานะ
                </label>
                <select
                  id="repo-status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as StatusFilter)
                  }
                  className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900"
                >
                  <option value="all">ทั้งหมด</option>
                  <option value={SubmissionStatusCode.NotStarted}>
                    {SubmissionStatus.NotStarted}
                  </option>
                  <option value={SubmissionStatusCode.InProgress}>
                    {SubmissionStatus.InProgress}
                  </option>
                  <option value={SubmissionStatusCode.Draft}>
                    {SubmissionStatus.DraftSaved}
                  </option>
                  <option value={SubmissionStatusCode.Submitted}>
                    {SubmissionStatus.Submitted}
                  </option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-beige-200 pt-3 text-xs">
              <p className="font-medium text-ink-700 tabular-nums">
                พบรายการเอกสารทั้งหมด {filteredItems.length} รายการ
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1 text-xs font-medium text-ink-900 hover:border-olive-700 hover:text-olive-800 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>ล้างตัวกรอง</span>
                </button>
              ) : null}
            </div>
          </section>

          {/* Categorized Document List */}
          {allItems.length === 0 ? (
            <EmptyState
              title="ยังไม่มีไฟล์เอกสารหรือลิงก์อ้างอิงในคลัง"
              description="เมื่อมีการแนบลิงก์ไฟล์ Google Drive หรือลิงก์เอกสารออนไลน์ในหมวดหมู่ใด รายการทั้งหมดจะรวบรวมมาแสดงในหน้านี้"
            />
          ) : groupedByCategory.length === 0 ? (
            <EmptyState
              title="ไม่พบรายการเอกสารที่ตรงกับเงื่อนไขการค้นหา"
              description="ลองเปลี่ยนคำค้นหา หมวดหมู่ ปี พ.ศ. หรือสถานะการส่งข้อมูล เพื่อดูรายการอื่นในคลังเอกสาร"
              actionLabel="ล้างตัวกรอง"
              onAction={handleClearFilters}
            />
          ) : (
            <div className="space-y-6">
              {groupedByCategory.map(({ meta, submission, items }) => {
                if (!submission) return null;
                return (
                  <section
                    key={meta.categoryId}
                    aria-labelledby={`repo-group-${meta.categoryId}`}
                    className="overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]"
                  >
                    <div className="flex flex-col gap-3 border-b border-beige-300 bg-cream-100/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-xs tabular-nums text-umber-600">
                            {meta.orderLabel}.
                          </span>
                          <h2
                            id={`repo-group-${meta.categoryId}`}
                            className="font-serif text-base font-semibold text-ink-900"
                          >
                            {submission.categoryTitleTh}
                          </h2>
                          <StatusLabel
                            status={statusCodeToThaiLabel(submission.status)}
                          />
                        </div>
                        <p className="text-xs text-ink-500 tabular-nums">
                          {items.length} รายการ · อัปเดตล่าสุด:{' '}
                          {formatTimestampBE(submission.updatedAt, {
                            variant: 'short',
                          })}
                          {submission.updatedBy
                            ? ` · โดย ${submission.updatedBy}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInspectedSubmission(submission)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>รายละเอียด / หมายเหตุ</span>
                        </button>
                        {isAuditee ? (
                          <button
                            type="button"
                            onClick={() => onOpenCategory(submission.categoryId)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap"
                          >
                            <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>แก้ไขในหมวดหมู่นี้</span>
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <ul className="divide-y divide-beige-200">
                      {items.map((item) => {
                        const driveDownloadUrl = getGoogleDriveDownloadUrl(
                          item.url,
                        );
                        return (
                          <li
                            key={item.key}
                            className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-beige-200 bg-cream-50 text-olive-700">
                                {item.kind === 'file' ? (
                                  <FileText
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Link2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 space-y-1">
                                <p className="text-sm font-medium text-ink-900">
                                  {item.title}
                                </p>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500 tabular-nums">
                                  <span>
                                    {item.kind === 'file'
                                      ? 'ไฟล์เอกสารแนบ'
                                      : 'ลิงก์ออนไลน์'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.submission.categoryTitleTh}</span>
                                  {item.yearBE !== null ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-medium text-umber-600">
                                        พ.ศ. {item.yearBE}
                                      </span>
                                    </>
                                  ) : null}
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    อัปเดต{' '}
                                    {formatTimestampBE(
                                      item.submission.updatedAt,
                                      { variant: 'short' },
                                    )}
                                  </span>
                                  {item.submission.updatedBy ? (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{item.submission.updatedBy}</span>
                                    </>
                                  ) : null}
                                </div>
                                {item.itemNotes ? (
                                  <p className="text-xs text-ink-700">
                                    คำอธิบาย: {item.itemNotes}
                                  </p>
                                ) : null}
                              </div>
                            </div>

                            {/* Item Action Buttons */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 lg:pl-0">
                              {item.url ? (
                                <>
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap"
                                  >
                                    <span>เปิดดูเอกสาร</span>
                                    <ExternalLink
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </a>

                                  {driveDownloadUrl ? (
                                    <a
                                      href={driveDownloadUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                                    >
                                      <Download
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>ดาวน์โหลด</span>
                                    </a>
                                  ) : null}

                                  <button
                                    type="button"
                                    onClick={() => void handleCopyLink(item.url)}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                                  >
                                    <Copy
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>คัดลอกลิงก์</span>
                                  </button>
                                </>
                              ) : null}

                              <button
                                type="button"
                                onClick={() =>
                                  setInspectedSubmission(item.submission)
                                }
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>รายละเอียด</span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Inspect Details Modal */}
      {inspectedSubmission ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/45 px-4 py-6"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8] shadow-lg">
            <div className="flex items-start justify-between gap-4 border-b border-beige-300 bg-cream-100/70 px-5 py-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3
                    id="inspect-modal-title"
                    className="font-serif text-xl font-semibold text-ink-900"
                  >
                    {inspectedSubmission.categoryTitleTh}
                  </h3>
                  <StatusLabel
                    status={statusCodeToThaiLabel(inspectedSubmission.status)}
                  />
                </div>
                <p className="text-xs text-ink-500 tabular-nums">
                  อัปเดตล่าสุด:{' '}
                  {formatTimestampBE(inspectedSubmission.updatedAt, {
                    includeTime: true,
                    variant: 'full',
                  })}
                  {inspectedSubmission.updatedBy
                    ? ` · โดย ${inspectedSubmission.updatedBy}`
                    : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setInspectedSubmission(null)}
                aria-label="ปิดหน้าต่างรายละเอียด"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md border border-beige-300 bg-cream-50 text-ink-700 hover:border-olive-700 hover:text-ink-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-5 text-sm">
              {inspectedSubmission.submittedAt ? (
                <div className="rounded-md border border-[#C5D1B8] bg-[#EBF0E5] px-3.5 py-2.5 text-xs text-olive-800 tabular-nums">
                  ยืนยันส่งข้อมูลเรียบร้อยเมื่อ:{' '}
                  {formatTimestampBE(inspectedSubmission.submittedAt, {
                    includeTime: true,
                    variant: 'full',
                  })}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-umber-600">
                  รายละเอียดภาพรวม
                </h4>
                <p className="whitespace-pre-wrap rounded-md border border-beige-200 bg-cream-50 p-3 text-sm leading-relaxed text-ink-900">
                  {inspectedSubmission.description.trim() ||
                    'ยังไม่มีรายละเอียดภาพรวม'}
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-umber-600">
                  หมายเหตุถึงผู้ตรวจสอบ
                </h4>
                <p className="whitespace-pre-wrap rounded-md border border-beige-200 bg-cream-50 p-3 text-sm leading-relaxed text-ink-900">
                  {inspectedSubmission.notes.trim() || 'ไม่มีหมายเหตุเพิ่มเติม'}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-umber-600 tabular-nums">
                  รายการไฟล์เอกสารแนบ ({inspectedSubmission.fileReferences.length})
                </h4>
                {inspectedSubmission.fileReferences.length === 0 ? (
                  <p className="text-xs text-ink-500">ไม่มีรายการไฟล์เอกสารแนบ</p>
                ) : (
                  <ul className="divide-y divide-beige-200 rounded-md border border-beige-200 bg-cream-50">
                    {inspectedSubmission.fileReferences.map((f) => (
                      <li
                        key={f.id}
                        className="flex flex-col gap-2 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-medium text-ink-900">
                            {f.fileName}
                          </p>
                          {f.notes ? (
                            <p className="text-ink-700">{f.notes}</p>
                          ) : null}
                        </div>
                        {f.fileUrl ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopyLink(f.fileUrl)}
                              className="rounded border border-beige-300 bg-[#FCFBF8] px-2.5 py-1 text-xs text-ink-900 hover:border-olive-700"
                            >
                              คัดลอกลิงก์
                            </button>
                            <a
                              href={f.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-olive-700 bg-olive-700 px-2.5 py-1 text-xs font-medium text-cream-50 hover:bg-olive-800"
                            >
                              <span>เปิดดู</span>
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-umber-600 tabular-nums">
                  ลิงก์ระบบ / เอกสารออนไลน์ ({inspectedSubmission.links.length})
                </h4>
                {inspectedSubmission.links.length === 0 ? (
                  <p className="text-xs text-ink-500">ไม่มีลิงก์อ้างอิงเพิ่มเติม</p>
                ) : (
                  <ul className="divide-y divide-beige-200 rounded-md border border-beige-200 bg-cream-50">
                    {inspectedSubmission.links.map((l) => (
                      <li
                        key={l.id}
                        className="flex flex-col gap-2 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-ink-900">
                            {l.title} · พ.ศ.{' '}
                            <span className="tabular-nums">{l.yearBE}</span>
                          </p>
                          <p className="truncate text-ink-500">{l.url}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopyLink(l.url)}
                            className="rounded border border-beige-300 bg-[#FCFBF8] px-2.5 py-1 text-xs text-ink-900 hover:border-olive-700"
                          >
                            คัดลอกลิงก์
                          </button>
                          <a
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-olive-700 bg-olive-700 px-2.5 py-1 text-xs font-medium text-cream-50 hover:bg-olive-800"
                          >
                            <span>เปิดดู</span>
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-beige-300 bg-cream-100/40 px-5 py-3.5">
              {isAuditee ? (
                <button
                  type="button"
                  onClick={() => {
                    const catId = inspectedSubmission.categoryId;
                    setInspectedSubmission(null);
                    onOpenCategory(catId);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-4 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800"
                >
                  <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>แก้ไขในหมวดหมู่นี้</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setInspectedSubmission(null)}
                className="min-h-[38px] rounded-md border border-beige-300 bg-[#FCFBF8] px-4 py-1.5 text-xs font-medium text-ink-900 hover:border-umber-500"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
