import { useMemo, useState } from 'react';
import { Loader2, Plus, RefreshCw, Search } from 'lucide-react';
import { DEFAULT_AUDIT_CATEGORIES } from '../../services/firestoreService';
import {
  AuditCategoryId,
  AuditSubmissionRecord,
  SubmissionStatus,
  SubmissionStatusCode,
  UserRole,
} from '../../types/audit';
import { EmptyState } from '../ui/EmptyState';
import { TopicCard } from '../ui/TopicCard';

interface TopicOverviewSectionProps {
  readonly submissions: readonly AuditSubmissionRecord[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly sectionId?: string;
  readonly currentRole: UserRole;
  readonly seeding: boolean;
  readonly onInitializeDefaults: () => Promise<void>;
  readonly onRefresh: () => Promise<void>;
  readonly onOpenCategory: (categoryId: AuditCategoryId) => void;
}

type StatusFilter = 'all' | SubmissionStatusCode;

const FILTER_OPTIONS: readonly {
  readonly value: StatusFilter;
  readonly label: string;
}[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: SubmissionStatusCode.NotStarted, label: SubmissionStatus.NotStarted },
  { value: SubmissionStatusCode.InProgress, label: SubmissionStatus.InProgress },
  { value: SubmissionStatusCode.Draft, label: SubmissionStatus.DraftSaved },
  { value: SubmissionStatusCode.Submitted, label: SubmissionStatus.Submitted },
];

export function TopicOverviewSection({
  submissions,
  loading,
  error,
  sectionId = 'topic-overview',
  currentRole,
  seeding,
  onInitializeDefaults,
  onRefresh,
  onOpenCategory,
}: TopicOverviewSectionProps) {
  const isAuditor = currentRole === UserRole.Auditor;

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categoryMetaMap = useMemo(() => {
    const map = new Map<
      AuditCategoryId,
      (typeof DEFAULT_AUDIT_CATEGORIES)[number]
    >();
    for (const cat of DEFAULT_AUDIT_CATEGORIES) {
      map.set(cat.categoryId, cat);
    }
    return map;
  }, []);

  const filteredSubmissions = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      const meta = categoryMetaMap.get(item.categoryId);
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        item.categoryTitleTh.toLowerCase().includes(normalizedQuery) ||
        (meta?.scopeNote.toLowerCase().includes(normalizedQuery) ?? false) ||
        item.description.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [submissions, statusFilter, searchQuery, categoryMetaMap]);

  const handleResetFilters = () => {
    setStatusFilter('all');
    setSearchQuery('');
  };

  const missingDefaultsCount = Math.max(
    0,
    DEFAULT_AUDIT_CATEGORIES.length - submissions.length,
  );

  return (
    <section aria-labelledby={`${sectionId}-heading`} className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2
            id={`${sectionId}-heading`}
            className="font-serif text-lg font-semibold text-ink-900"
          >
            รายการหัวข้อเอกสารตรวจสอบภายใน (5 หัวข้อหลัก)
          </h2>
          <p className="text-xs text-ink-500">
            เชื่อมต่อ Cloud Firestore · กดปุ่ม “เปิดรายการ →” เพื่อดูรายละเอียด{isAuditor || currentRole === UserRole.Admin ? 'เอกสาร' : 'และบันทึกข้อมูล'}ในแต่ละหมวดหมู่
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {missingDefaultsCount > 0 && !isAuditor && !loading ? (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onInitializeDefaults()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3.5 py-2 text-xs font-medium text-cream-50 transition-colors hover:bg-olive-800 disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>สร้างหัวข้อเริ่มต้น ({missingDefaultsCount})</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-olive-700 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>รีเฟรช</span>
          </button>

          <div className="w-full sm:w-64">
            <label htmlFor={`${sectionId}-search`} className="sr-only">
              ค้นหาหัวข้อเอกสาร
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
              <input
                id={`${sectionId}-search`}
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="ค้นหาชื่อหัวข้อหรือรายละเอียด..."
                className="min-h-[40px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500 focus:border-olive-700 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Status filter bar */}
      <div
        role="group"
        aria-label="กรองตามสถานะการส่งข้อมูล"
        className="flex flex-wrap items-center gap-1.5 border-b border-beige-200 pb-3"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = statusFilter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatusFilter(option.value)}
              aria-pressed={isActive}
              className={`min-h-[36px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-olive-700 bg-olive-700 text-cream-50'
                  : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500 hover:text-ink-900'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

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
          <span>กำลังโหลดข้อมูลหัวข้อเอกสารจาก Cloud Firestore...</span>
        </div>
      ) : submissions.length === 0 ? (
        <EmptyState
          title="ยังไม่มีข้อมูลหัวข้อเอกสารในฐานข้อมูล"
          description={
            isAuditor
              ? 'ผู้ดูแลระบบหรือผู้รับการตรวจสอบยังไม่ได้สร้างข้อมูลเริ่มต้นของหัวข้อเอกสารทั้ง 5 รายการ'
              : 'เริ่มต้นใช้งานโดยกดปุ่มด้านล่างเพื่อสร้างเอกสารตั้งต้นทั้ง 5 หัวข้อด้วยสถานะ "ยังไม่เริ่ม"'
          }
          actionLabel={isAuditor ? undefined : 'สร้างหัวข้อเริ่มต้นทั้ง 5 รายการ'}
          onAction={isAuditor ? undefined : () => void onInitializeDefaults()}
        />
      ) : filteredSubmissions.length === 0 ? (
        <EmptyState
          title="ไม่พบหัวข้อที่ตรงกับเงื่อนไขการกรอง"
          description="ไม่มีหัวข้อเอกสารในสถานะหรือคำค้นหาที่เลือกไว้ คุณสามารถล้างตัวกรองเพื่อกลับมาดูรายการหัวข้อทั้งหมด"
          actionLabel="ล้างตัวกรองทั้งหมด"
          onAction={handleResetFilters}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8] md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-beige-300 bg-cream-100/70 text-xs font-medium text-ink-500">
                  <th scope="col" className="w-14 py-3 pl-4 pr-3">
                    ลำดับ
                  </th>
                  <th scope="col" className="px-3 py-3">
                    หัวข้อเอกสาร
                  </th>
                  <th scope="col" className="w-48 px-3 py-3">
                    สถานะ
                  </th>
                  <th scope="col" className="w-36 px-3 py-3">
                    อัปเดตล่าสุด (พ.ศ.)
                  </th>
                  <th scope="col" className="w-36 px-3 py-3 text-right">
                    ลิงก์ / เอกสารอ้างอิง
                  </th>
                  <th scope="col" className="w-36 py-3 pl-3 pr-4 text-right">
                    ดำเนินการ
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((submission) => {
                  const meta = categoryMetaMap.get(submission.categoryId);
                  return (
                    <TopicCard
                      key={submission.categoryId}
                      submission={submission}
                      orderLabel={meta?.orderLabel ?? '•'}
                      scopeNote={meta?.scopeNote ?? ''}
                      timeframeNote={meta?.timeframeNote}
                      onOpen={(item) => onOpenCategory(item.categoryId)}
                      layout="row"
                    />
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredSubmissions.map((submission) => {
              const meta = categoryMetaMap.get(submission.categoryId);
              return (
                <TopicCard
                  key={submission.categoryId}
                  submission={submission}
                  orderLabel={meta?.orderLabel ?? '•'}
                  scopeNote={meta?.scopeNote ?? ''}
                  timeframeNote={meta?.timeframeNote}
                  onOpen={(item) => onOpenCategory(item.categoryId)}
                  layout="card"
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
