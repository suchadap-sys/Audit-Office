import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { Timestamp } from 'firebase/firestore';
import { AuthorizedUserProfile } from '../services/authService';
import {
  DEFAULT_AUDIT_CATEGORIES,
  listSyncedUsers,
} from '../services/firestoreService';
import {
  AuditCategoryId,
  AuditLogRecord,
  AuditSubmissionRecord,
  NavSectionId,
  SubmissionStatus,
  SubmissionStatusCode,
  UserProfileRecord,
  UserRole,
} from '../types/audit';
import { formatTimestampBE } from '../utils/thaiDate';
import { EmptyState } from './ui/EmptyState';
import { StatusLabel } from './ui/StatusLabel';
import { TopicCard } from './ui/TopicCard';

interface DashboardProps {
  readonly authorizedProfile: AuthorizedUserProfile;
  readonly submissions: readonly AuditSubmissionRecord[];
  readonly auditLogs: readonly AuditLogRecord[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly seeding: boolean;
  readonly onInitializeDefaults: () => Promise<void>;
  readonly onRefresh: () => Promise<void>;
  readonly onOpenCategory: (categoryId: AuditCategoryId) => void;
  readonly onNavigateSection: (section: NavSectionId) => void;
}

type QuickFilterTab = 'all' | 'pending' | 'submitted';

const TOTAL_CATEGORIES_TARGET = 5;

function getThaiRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.Auditee:
      return 'หน่วยรับตรวจ (ผู้ส่งข้อมูล)';
    case UserRole.Auditor:
      return 'ผู้ตรวจสอบ (เรียกดูข้อมูล)';
    case UserRole.Admin:
      return 'ผู้ดูแลระบบ';
  }
}

export function Dashboard({
  authorizedProfile,
  submissions,
  auditLogs,
  loading,
  error,
  seeding,
  onInitializeDefaults,
  onRefresh,
  onOpenCategory,
  onNavigateSection,
}: DashboardProps) {
  const isAdmin = authorizedProfile.role === UserRole.Admin;
  const isAuditor = authorizedProfile.role === UserRole.Auditor;

  const [quickFilter, setQuickFilter] = useState<QuickFilterTab>('all');
  const [registeredUsers, setRegisteredUsers] = useState<UserProfileRecord[]>(
    [],
  );
  const [usersLoading, setUsersLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    setUsersLoading(true);
    listSyncedUsers()
      .then((list) => {
        if (active) setRegisteredUsers(list);
      })
      .catch(() => {
        if (active) setRegisteredUsers([]);
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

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

  const metrics = useMemo(() => {
    let submitted = 0;
    let draft = 0;
    let inProgress = 0;
    let notStarted = 0;
    let totalFiles = 0;
    let totalLinks = 0;
    let latestUpdated: Timestamp | null = null;

    for (const item of submissions) {
      if (item.status === SubmissionStatusCode.Submitted) submitted += 1;
      else if (item.status === SubmissionStatusCode.Draft) draft += 1;
      else if (item.status === SubmissionStatusCode.InProgress) inProgress += 1;
      else notStarted += 1;

      totalFiles += item.fileReferences.length;
      totalLinks += item.links.length;

      if (item.updatedAt) {
        if (
          !latestUpdated ||
          item.updatedAt.toMillis() > latestUpdated.toMillis()
        ) {
          latestUpdated = item.updatedAt;
        }
      }
    }

    const unsubmittedFromRecords = submissions
      .filter((s) => s.status !== SubmissionStatusCode.Submitted)
      .map((s) => s.categoryTitleTh);

    const existingIds = new Set(submissions.map((s) => s.categoryId));
    const missingTitles = DEFAULT_AUDIT_CATEGORIES.filter(
      (c) => !existingIds.has(c.categoryId),
    ).map((c) => c.categoryTitleTh);

    const pendingTitles = [...unsubmittedFromRecords, ...missingTitles];
    const percentage = Math.round(
      (submitted / TOTAL_CATEGORIES_TARGET) * 100,
    );

    return {
      submitted,
      draft,
      inProgress,
      notStarted,
      totalFiles,
      totalLinks,
      latestUpdated,
      pendingTitles,
      percentage: Math.min(100, Math.max(0, percentage)),
    };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    if (quickFilter === 'submitted') {
      return submissions.filter(
        (s) => s.status === SubmissionStatusCode.Submitted,
      );
    }
    if (quickFilter === 'pending') {
      return submissions.filter(
        (s) => s.status !== SubmissionStatusCode.Submitted,
      );
    }
    return submissions;
  }, [submissions, quickFilter]);

  const adminUserSummary = useMemo(() => {
    let adminCount = 0;
    let auditorCount = 0;
    let auditeeCount = 0;

    for (const u of registeredUsers) {
      if (u.role === 'admin') adminCount += 1;
      else if (u.role === 'auditor') auditorCount += 1;
      else auditeeCount += 1;
    }

    return {
      total: registeredUsers.length,
      adminCount,
      auditorCount,
      auditeeCount,
    };
  }, [registeredUsers]);

  const missingDefaultsCount = Math.max(
    0,
    DEFAULT_AUDIT_CATEGORIES.length - submissions.length,
  );

  return (
    <div className="space-y-10">
      {/* 1. Auditee Unit Profile & Summary Header */}
      <section
        aria-labelledby="unit-summary-heading"
        className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 sm:p-6 md:p-7"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-umber-600">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>สรุปข้อมูลหน่วยรับตรวจ</span>
            </div>
            <h1
              id="unit-summary-heading"
              className="font-serif text-2xl font-semibold leading-snug text-ink-900 sm:text-3xl"
            >
              สำนักทะเบียน มหาวิทยาลัยกรุงเทพ
            </h1>
            <p className="text-sm text-ink-700">
              Office of the Registrar, Bangkok University · พอร์ทัลจัดส่งและติดตามเอกสารตรวจสอบภายใน
            </p>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-beige-200 pt-4 text-xs lg:items-end lg:border-t-0 lg:pt-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-ink-500">ผู้ใช้งานปัจจุบัน:</span>
              <span className="font-medium text-ink-900">
                {authorizedProfile.displayName} ({authorizedProfile.email})
              </span>
              <span className="rounded-md border border-beige-300 bg-cream-100 px-2.5 py-0.5 font-medium text-olive-800 whitespace-nowrap">
                {getThaiRoleLabel(authorizedProfile.role)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-ink-500 tabular-nums">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>อัปเดตข้อมูลล่าสุดของหน่วยงาน:</span>
              <span className="font-medium text-ink-900">
                {metrics.latestUpdated
                  ? formatTimestampBE(metrics.latestUpdated, {
                      includeTime: true,
                    })
                  : 'ยังไม่มีการอัปเดตข้อมูล'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Submission Progress Overview */}
      <section aria-labelledby="progress-overview-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="progress-overview-heading"
            className="font-serif text-lg font-semibold text-ink-900"
          >
            ความคืบหน้าการส่งข้อมูล
          </h2>
          <p className="text-xs text-ink-500">
            ซิงค์ข้อมูลแบบเรียลไทม์จาก Cloud Firestore (asia-southeast1)
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
          {/* Hero Progress Metric & Minimalist Linear Bar */}
          <div className="space-y-4 border-b border-beige-200 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-serif text-3xl font-semibold tabular-nums text-ink-900 sm:text-4xl">
                    {loading ? '—' : `${metrics.submitted} / ${TOTAL_CATEGORIES_TARGET}`}
                  </span>
                  <span className="text-sm font-medium text-olive-800 tabular-nums">
                    ({loading ? '—' : `${metrics.percentage}%`})
                  </span>
                </div>
                <p className="text-sm text-ink-700 tabular-nums">
                  ส่งข้อมูลเรียบร้อยแล้ว {loading ? '—' : metrics.submitted} หมวดหมู่ จากทั้งหมด {TOTAL_CATEGORIES_TARGET} หมวดหมู่
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-700 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <FileText
                    className="h-3.5 w-3.5 text-olive-700"
                    aria-hidden="true"
                  />
                  <span>
                    เอกสารแนบทั้งหมด {loading ? '—' : metrics.totalFiles} รายการ
                  </span>
                </span>
                <span aria-hidden="true" className="text-ink-500">
                  •
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Link2
                    className="h-3.5 w-3.5 text-umber-600"
                    aria-hidden="true"
                  />
                  <span>
                    ลิงก์อ้างอิง {loading ? '—' : metrics.totalLinks} รายการ
                  </span>
                </span>
              </div>
            </div>

            {/* Minimalist Olive-Green Linear Progress Bar */}
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={loading ? 0 : metrics.percentage}
              aria-label="ความคืบหน้าการส่งเอกสารทั้ง 5 หมวดหมู่"
              className="h-2.5 w-full overflow-hidden rounded-full bg-beige-200"
            >
              <div
                className="h-full rounded-full bg-olive-700 transition-all duration-300"
                style={{ width: `${loading ? 0 : metrics.percentage}%` }}
              />
            </div>
          </div>

          {/* 4-Status Breakdown */}
          <div className="grid grid-cols-2 divide-y divide-beige-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="flex flex-col justify-between p-4 sm:p-5">
              <StatusLabel status={SubmissionStatus.Submitted} emphasis="subtle" />
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-semibold tabular-nums text-ink-900">
                  {loading ? '—' : metrics.submitted}
                </span>
                <span className="text-xs text-ink-500">หมวดหมู่</span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 sm:p-5">
              <StatusLabel status={SubmissionStatus.DraftSaved} emphasis="subtle" />
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-semibold tabular-nums text-ink-900">
                  {loading ? '—' : metrics.draft}
                </span>
                <span className="text-xs text-ink-500">หมวดหมู่</span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 sm:p-5">
              <StatusLabel status={SubmissionStatus.InProgress} emphasis="subtle" />
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-semibold tabular-nums text-ink-900">
                  {loading ? '—' : metrics.inProgress}
                </span>
                <span className="text-xs text-ink-500">หมวดหมู่</span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 sm:p-5">
              <StatusLabel status={SubmissionStatus.NotStarted} emphasis="subtle" />
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-serif text-2xl font-semibold tabular-nums text-ink-900">
                  {loading ? '—' : metrics.notStarted}
                </span>
                <span className="text-xs text-ink-500">หมวดหมู่</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Pending vs Completed Highlight + Quick Filter + 5 Category Cards */}
      <section aria-labelledby="dashboard-categories-heading" className="space-y-5">
        {!loading && !error ? (
          metrics.submitted === TOTAL_CATEGORIES_TARGET &&
          submissions.length === TOTAL_CATEGORIES_TARGET ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-[#C5D1B8] bg-[#EBF0E5] px-4 py-3 text-sm font-medium text-olive-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>จัดส่งข้อมูลครบถ้วนทั้ง 5 หมวดหมู่เรียบร้อยแล้ว</span>
            </div>
          ) : (
            <div className="rounded-lg border border-beige-300 bg-cream-100/70 px-4 py-3 text-xs leading-relaxed text-ink-700">
              <span className="font-semibold text-umber-600">
                หมวดหมู่ที่รอดำเนินการส่ง:{' '}
              </span>
              <span>{metrics.pendingTitles.join(', ')}</span>
            </div>
          )
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2
              id="dashboard-categories-heading"
              className="font-serif text-lg font-semibold text-ink-900"
            >
              รายการหมวดหมู่เอกสารตรวจสอบภายใน
            </h2>
            <p className="text-xs text-ink-500">
              เลือกหมวดหมู่ที่ต้องการเพื่อตรวจสอบหรือบันทึกข้อมูลเอกสาร
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {missingDefaultsCount > 0 && !isAuditor && !loading ? (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void onInitializeDefaults()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3.5 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 disabled:opacity-60 whitespace-nowrap"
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
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>รีเฟรช</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Tabs */}
        <div
          role="group"
          aria-label="ตัวกรองด่วนสถานะหมวดหมู่"
          className="flex flex-wrap items-center gap-1.5 border-b border-beige-200 pb-3"
        >
          <button
            type="button"
            onClick={() => setQuickFilter('all')}
            aria-pressed={quickFilter === 'all'}
            className={`min-h-[36px] rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              quickFilter === 'all'
                ? 'border-olive-700 bg-olive-700 text-cream-50'
                : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500'
            }`}
          >
            ทั้งหมด ({submissions.length})
          </button>
          <button
            type="button"
            onClick={() => setQuickFilter('pending')}
            aria-pressed={quickFilter === 'pending'}
            className={`min-h-[36px] rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              quickFilter === 'pending'
                ? 'border-olive-700 bg-olive-700 text-cream-50'
                : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500'
            }`}
          >
            ยังไม่ส่ง ({Math.max(0, submissions.length - metrics.submitted)})
          </button>
          <button
            type="button"
            onClick={() => setQuickFilter('submitted')}
            aria-pressed={quickFilter === 'submitted'}
            className={`min-h-[36px] rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              quickFilter === 'submitted'
                ? 'border-olive-700 bg-olive-700 text-cream-50'
                : 'border-beige-300 bg-[#FCFBF8] text-ink-700 hover:border-umber-500'
            }`}
          >
            ส่งข้อมูลเรียบร้อย ({metrics.submitted})
          </button>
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
            <span>กำลังโหลดข้อมูลความคืบหน้าจาก Cloud Firestore...</span>
          </div>
        ) : submissions.length === 0 ? (
          <EmptyState
            title="ยังไม่มีข้อมูลหัวข้อเอกสารในฐานข้อมูล"
            description={
              isAuditor
                ? 'ผู้ดูแลระบบหรือผู้รับการตรวจสอบยังไม่ได้สร้างข้อมูลเริ่มต้นของหัวข้อเอกสารทั้ง 5 รายการ'
                : 'เริ่มต้นใช้งานโดยกดปุ่มด้านล่างเพื่อสร้างเอกสารตั้งต้นทั้ง 5 หัวข้อด้วยสถานะ "ยังไม่เริ่ม"'
            }
            actionLabel={
              isAuditor ? undefined : 'สร้างหัวข้อเริ่มต้นทั้ง 5 รายการ'
            }
            onAction={
              isAuditor ? undefined : () => void onInitializeDefaults()
            }
          />
        ) : filteredSubmissions.length === 0 ? (
          <EmptyState
            title="ไม่มีหมวดหมู่ในตัวกรองที่เลือก"
            description="คุณสามารถเลือก “ทั้งหมด” เพื่อดูรายการหมวดหมู่เอกสารทั้งหมดได้"
            actionLabel="แสดงทั้งหมด"
            onAction={() => setQuickFilter('all')}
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
                      หมวดหมู่เอกสาร
                    </th>
                    <th scope="col" className="w-48 px-3 py-3">
                      สถานะ
                    </th>
                    <th scope="col" className="w-36 px-3 py-3">
                      อัปเดตล่าสุด (พ.ศ.)
                    </th>
                    <th scope="col" className="w-48 px-3 py-3 text-right">
                      สรุปรายการ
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

      {/* Recent Audit Logs */}
      <section aria-labelledby="dashboard-logs-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-olive-700" aria-hidden="true" />
            <h2
              id="dashboard-logs-heading"
              className="font-serif text-lg font-semibold text-ink-900"
            >
              ประวัติการดำเนินการล่าสุด
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection(NavSectionId.Documents)}
            className="inline-flex items-center gap-1 text-xs font-medium text-olive-700 underline-offset-4 hover:underline"
          >
            <span>ไปที่คลังเอกสารทั้งหมด</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {auditLogs.length === 0 ? (
          <p className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-4 text-xs text-ink-500">
            ยังไม่มีประวัติการบันทึกหรือแก้ไขข้อมูลในระบบ
          </p>
        ) : (
          <div className="divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
            {auditLogs.slice(0, 6).map((log) => (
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
                  {formatTimestampBE(log.timestamp, { includeTime: true })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Admin Quick User Summary (Visible ONLY to admin) */}
      {isAdmin ? (
        <section
          aria-labelledby="admin-user-summary-heading"
          className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-umber-600">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>สรุปผู้ใช้งานในระบบ (เฉพาะผู้ดูแลระบบ)</span>
              </div>
              <h2
                id="admin-user-summary-heading"
                className="font-serif text-lg font-semibold text-ink-900"
              >
                บัญชีที่เข้าใช้งานในระบบแล้ว:{' '}
                <span className="tabular-nums">
                  {usersLoading ? '—' : adminUserSummary.total}
                </span>{' '}
                บัญชี
              </h2>
              <p className="text-xs text-ink-500 tabular-nums">
                Admin {usersLoading ? '—' : adminUserSummary.adminCount} ·
                Auditor {usersLoading ? '—' : adminUserSummary.auditorCount} ·
                Auditee {usersLoading ? '—' : adminUserSummary.auditeeCount}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection(NavSectionId.AdminUsers)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap shrink-0"
            >
              <span>จัดการผู้ใช้งาน</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
