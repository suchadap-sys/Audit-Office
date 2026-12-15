import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Info,
  Link2,
  Loader2,
  Lock,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_AUDIT_CATEGORIES,
  updateAuditSubmission,
} from '../services/firestoreService';
import {
  AuditCategoryId,
  AuditSubmissionRecord,
  ExternalLinkItem,
  FileReferenceItem,
  statusCodeToThaiLabel,
  SubmissionStatusCode,
  UserRole,
} from '../types/audit';
import { formatTimestampBE } from '../utils/thaiDate';
import { StatusLabel } from './ui/StatusLabel';

interface CategorySubmissionFormProps {
  readonly submission: AuditSubmissionRecord;
  readonly currentRole: UserRole;
  readonly userEmail: string;
  readonly onBack: () => void;
  readonly onSaved: () => Promise<void>;
}

const CATEGORY_GUIDANCE_MAP: Record<AuditCategoryId, string> = {
  [AuditCategoryId.Workflow]:
    'แผนผังกระบวนการทำงาน (Workflow) และคู่มือการปฏิบัติงานของสำนักทะเบียน',
  [AuditCategoryId.Applications]:
    'รายชื่อระบบสารสนเทศ/โปรแกรมประยุกต์ที่ใช้งาน รายละเอียดการเข้าถึง และคู่มือระบบ',
  [AuditCategoryId.Regulations]:
    'กฎ ระเบียบ ข้อบังคับ ประกาศ หรือคำสั่งที่เกี่ยวข้องกับการดำเนินงาน',
  [AuditCategoryId.StrategicPlan]:
    'แผนกลยุทธ์ แผนปฏิบัติงานประจำปี และตัวชี้วัด (KPI)',
  [AuditCategoryId.MeetingMinutes]:
    'รายงานการประชุมที่เกี่ยวข้อง ครอบคลุมตั้งแต่ปี พ.ศ. 2563 จนถึงปัจจุบัน (โปรดระบุปี พ.ศ. ตั้งแต่ 2563 เป็นต้นไปในแต่ละรายการ)',
};

const YEAR_BE_OPTIONS: readonly number[] = [
  2570, 2569, 2568, 2567, 2566, 2565, 2564, 2563, 2562, 2561, 2560,
];

function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed);
}

export function CategorySubmissionForm({
  submission,
  currentRole,
  userEmail,
  onBack,
  onSaved,
}: CategorySubmissionFormProps) {
  const isAuditee = currentRole === UserRole.Auditee;
  const isSubmitted = submission.status === SubmissionStatusCode.Submitted;
  const isReadOnly = !isAuditee || isSubmitted;

  const categoryMeta = useMemo(
    () =>
      DEFAULT_AUDIT_CATEGORIES.find(
        (cat) => cat.categoryId === submission.categoryId,
      ),
    [submission.categoryId],
  );

  const [description, setDescription] = useState(submission.description);
  const [notes, setNotes] = useState(submission.notes);
  const [fileReferences, setFileReferences] = useState<FileReferenceItem[]>([
    ...submission.fileReferences,
  ]);
  const [links, setLinks] = useState<ExternalLinkItem[]>([
    ...submission.links,
  ]);

  const [savingAction, setSavingAction] = useState<
    'draft' | 'submit' | null
  >(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setDescription(submission.description);
    setNotes(submission.notes);
    setFileReferences([...submission.fileReferences]);
    setLinks([...submission.links]);
    setErrorMessage(null);
  }, [submission]);

  const handleCopyUrl = async (id: string, url: string) => {
    if (!url.trim()) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      setErrorMessage('ไม่สามารถคัดลอกลิงก์ไปยังคลิปบอร์ดได้');
    }
  };

  // Dynamic File Reference Handlers
  const handleAddFileReference = () => {
    if (fileReferences.length >= 50) {
      setErrorMessage('สามารถเพิ่มรายการไฟล์เอกสารได้สูงสุด 50 รายการต่อหมวดหมู่');
      return;
    }
    setErrorMessage(null);
    setFileReferences((prev) => [
      ...prev,
      {
        id: `file-${Date.now()}-${prev.length + 1}`,
        fileName: '',
        fileUrl: '',
        notes: '',
      },
    ]);
  };

  const handleUpdateFileReference = (
    id: string,
    field: keyof Omit<FileReferenceItem, 'id'>,
    value: string,
  ) => {
    setFileReferences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleRemoveFileReference = (id: string) => {
    setFileReferences((prev) => prev.filter((item) => item.id !== id));
  };

  // Dynamic External Link Handlers
  const handleAddLink = () => {
    if (links.length >= 50) {
      setErrorMessage('สามารถเพิ่มลิงก์อ้างอิงได้สูงสุด 50 รายการต่อหมวดหมู่');
      return;
    }
    setErrorMessage(null);
    setLinks((prev) => [
      ...prev,
      {
        id: `link-${Date.now()}-${prev.length + 1}`,
        title: '',
        url: '',
        yearBE: 2569,
      },
    ]);
  };

  const handleUpdateLink = (
    id: string,
    field: keyof Omit<ExternalLinkItem, 'id'>,
    value: string | number,
  ) => {
    setLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleRemoveLink = (id: string) => {
    setLinks((prev) => prev.filter((item) => item.id !== id));
  };

  const validateEntries = (requireContent: boolean): string | null => {
    for (const file of fileReferences) {
      if (!file.fileName.trim()) {
        return 'กรุณาระบุชื่อไฟล์เอกสารในทุกรายการไฟล์ที่เพิ่มไว้ (หรือลบรายการที่ไม่ได้ใช้ออก)';
      }
      if (!isValidHttpUrl(file.fileUrl)) {
        return `ลิงก์ของไฟล์ "${file.fileName.trim()}" ต้องขึ้นต้นด้วย https:// หรือ http://`;
      }
    }

    for (const link of links) {
      if (!link.title.trim()) {
        return 'กรุณาระบุชื่อลิงก์ / หัวข้อในทุกรายการลิงก์อ้างอิงที่เพิ่มไว้';
      }
      if (!isValidHttpUrl(link.url)) {
        return `URL ของลิงก์ "${link.title.trim()}" ต้องขึ้นต้นด้วย https:// หรือ http://`;
      }
      if (
        submission.categoryId === AuditCategoryId.MeetingMinutes &&
        link.yearBE < 2563
      ) {
        return `หมวดหมู่รายงานการประชุมต้องระบุปี พ.ศ. ตั้งแต่ 2563 เป็นต้นไป (พบปี พ.ศ. ${link.yearBE} ในรายการ "${link.title.trim()}")`;
      }
    }

    if (requireContent) {
      const hasDescription = description.trim().length > 0;
      const hasFiles = fileReferences.length > 0;
      const hasLinks = links.length > 0;
      if (!hasDescription && !hasFiles && !hasLinks) {
        return 'กรุณากรอกรายละเอียดภาพรวม หรือแนบรายการไฟล์/ลิงก์อย่างน้อย 1 รายการก่อนยืนยันส่งข้อมูล';
      }
    }

    return null;
  };

  const handleSaveDraft = async () => {
    setToastMessage(null);
    const validationError = validateEntries(false);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSavingAction('draft');
    setErrorMessage(null);
    try {
      await updateAuditSubmission({
        categoryId: submission.categoryId,
        status: SubmissionStatusCode.Draft,
        description,
        links,
        fileReferences,
        notes,
        updatedBy: userEmail,
      });
      await onSaved();
      setToastMessage('บันทึกร่างเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถบันทึกร่างลงฐานข้อมูลได้',
      );
    } finally {
      setSavingAction(null);
    }
  };

  const handleRequestSubmit = () => {
    setToastMessage(null);
    const validationError = validateEntries(true);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    setErrorMessage(null);
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    setShowConfirmModal(false);
    setSavingAction('submit');
    setErrorMessage(null);
    try {
      await updateAuditSubmission({
        categoryId: submission.categoryId,
        status: SubmissionStatusCode.Submitted,
        description,
        links,
        fileReferences,
        notes,
        updatedBy: userEmail,
      });
      await onSaved();
      setToastMessage('ส่งข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถยืนยันส่งข้อมูลได้ในขณะนี้',
      );
    } finally {
      setSavingAction(null);
    }
  };

  const isMeetingMinutes =
    submission.categoryId === AuditCategoryId.MeetingMinutes;

  return (
    <div className="space-y-8">
      {/* Top Back Navigation & Category Header */}
      <div className="space-y-5 border-b border-beige-300 pb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 transition-colors hover:border-olive-700 hover:text-olive-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>← กลับหน้าหลัก</span>
        </button>

        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-umber-600">
              หมวดหมู่ที่ {categoryMeta?.orderLabel ?? '•'} · ส่งเอกสารตรวจสอบภายใน
            </p>
            <h1 className="font-serif text-2xl font-semibold leading-snug text-ink-900 sm:text-3xl">
              {submission.categoryTitleTh}
            </h1>
            <p className="text-sm leading-relaxed text-ink-700">
              {CATEGORY_GUIDANCE_MAP[submission.categoryId]}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end shrink-0">
            <StatusLabel status={statusCodeToThaiLabel(submission.status)} />
            {submission.submittedAt ? (
              <span className="text-xs text-ink-500 tabular-nums">
                ส่งข้อมูลเมื่อ:{' '}
                {formatTimestampBE(submission.submittedAt, {
                  includeTime: true,
                })}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Role / Lock Banners */}
      {!isAuditee ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-beige-300 bg-[#FCFBF8] p-4 text-sm text-ink-700">
          <Eye
            className="mt-0.5 h-4 w-4 shrink-0 text-olive-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold text-ink-900">
              โหมดเรียกดูข้อมูล (Read-Only)
            </p>
            <p className="text-xs leading-relaxed text-ink-500">
              บทบาท {currentRole} สามารถตรวจสอบรายละเอียดและเปิด/คัดลอกลิงก์เอกสารทั้งหมดได้เท่านั้น ไม่สามารถเพิ่ม แก้ไข หรือส่งข้อมูลในหน้านี้
            </p>
          </div>
        </div>
      ) : isSubmitted ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#C5D1B8] bg-[#EBF0E5] p-4 text-sm text-olive-800">
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-olive-700"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">
              หมวดหมู่นี้ส่งข้อมูลเรียบร้อยแล้ว (โหมดอ่านอย่างเดียว)
            </p>
            <p className="text-xs leading-relaxed">
              ข้อมูลถูกล็อกหลังยืนยันการส่งตามกฎความปลอดภัยของระบบ หากจำเป็นต้องแก้ไขเพิ่มเติม กรุณาติดต่อผู้ดูแลระบบ (Admin)
            </p>
          </div>
        </div>
      ) : null}

      {/* Toast / Feedback Banners */}
      {toastMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#C5D1B8] bg-[#EBF0E5] px-4 py-3 text-sm font-medium text-olive-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#DFB9B0] bg-[#FDF4F2] px-4 py-3 text-sm font-medium text-[#8C2D19]"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Submission Form / Viewer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSaveDraft();
        }}
        className="space-y-8"
      >
        {/* 1. Overview Description */}
        <section
          aria-labelledby="section-desc"
          className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 md:p-6"
        >
          <label
            id="section-desc"
            htmlFor="cat-description"
            className="mb-2 block font-serif text-lg font-semibold text-ink-900"
          >
            1. รายละเอียดภาพรวม
          </label>
          <p className="mb-3 text-xs text-ink-500">
            สรุปภาพรวมของเอกสารและข้อมูลที่จัดส่งในหมวดหมู่ “{submission.categoryTitleTh}”
          </p>
          {isReadOnly ? (
            <div className="min-h-[88px] whitespace-pre-wrap rounded-md border border-beige-200 bg-cream-50 p-3.5 text-sm leading-relaxed text-ink-900">
              {description.trim() || 'ยังไม่มีรายละเอียดภาพรวม'}
            </div>
          ) : (
            <textarea
              id="cat-description"
              rows={4}
              maxLength={4000}
              disabled={savingAction !== null}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ระบุรายละเอียดภาพรวม ขอบเขต หรือสาระสำคัญของเอกสารในหมวดหมู่นี้..."
              className="w-full rounded-md border border-beige-300 bg-cream-50 px-3.5 py-2.5 text-sm leading-relaxed text-ink-900 placeholder:text-ink-500 focus:border-olive-700 focus:outline-none"
            />
          )}
        </section>

        {/* 2. Multi-File References via Google Drive / Cloud Links */}
        <section
          aria-labelledby="section-files"
          className="space-y-4 rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 md:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileText
                  className="h-4 w-4 text-olive-700"
                  aria-hidden="true"
                />
                <h2
                  id="section-files"
                  className="font-serif text-lg font-semibold text-ink-900"
                >
                  2. รายการไฟล์เอกสารแนบ (Google Drive / Cloud Links)
                </h2>
              </div>
              <p className="text-xs text-ink-500 tabular-nums">
                จำนวนที่บันทึกไว้: {fileReferences.length} รายการ
              </p>
            </div>

            {!isReadOnly ? (
              <button
                type="button"
                onClick={handleAddFileReference}
                disabled={savingAction !== null}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3.5 py-2 text-xs font-medium text-cream-50 transition-colors hover:bg-olive-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+ เพิ่มรายการไฟล์เอกสาร</span>
              </button>
            ) : null}
          </div>

          {!isReadOnly ? (
            <div className="flex items-start gap-2.5 rounded-md border border-beige-300 bg-cream-100/70 p-3.5 text-xs leading-relaxed text-ink-700">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-umber-600"
                aria-hidden="true"
              />
              <span>
                <strong>คำแนะนำการแนบไฟล์:</strong> เนื่องจากระบบทำงานบนโครงสร้างพื้นฐานแบบไม่มีค่าใช้จ่าย กรุณาอัปโหลดไฟล์เอกสารขึ้น <strong>Google Drive</strong> ของท่าน และตั้งค่าการแชร์สิทธิ์ให้เหมาะสม (เช่น <em>“เฉพาะผู้ใช้ในมหาวิทยาลัยกรุงเทพ (Bangkok University)”</em> หรือ <em>“ทุกคนที่มีลิงก์สามารถดูได้”</em>) จากนั้นคัดลอกลิงก์มาวางในช่องด้านล่าง
              </span>
            </div>
          ) : null}

          {fileReferences.length === 0 ? (
            <p className="rounded-md border border-dashed border-beige-300 bg-cream-50 px-4 py-6 text-center text-xs text-ink-500">
              ยังไม่มีรายการไฟล์เอกสารแนบในหมวดหมู่นี้
            </p>
          ) : isReadOnly ? (
            <ul className="divide-y divide-beige-200 rounded-md border border-beige-200 bg-cream-50">
              {fileReferences.map((file, index) => (
                <li
                  key={file.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium text-ink-900">
                      <span className="mr-1.5 font-mono text-xs text-umber-600 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      {file.fileName}
                    </p>
                    {file.notes ? (
                      <p className="text-xs text-ink-700">{file.notes}</p>
                    ) : null}
                    {file.fileUrl ? (
                      <p className="truncate text-xs text-ink-500">
                        {file.fileUrl}
                      </p>
                    ) : null}
                  </div>
                  {file.fileUrl ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(file.id, file.fileUrl)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                      >
                        {copiedId === file.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-olive-700" aria-hidden="true" />
                            <span>คัดลอกแล้ว</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>คัดลอกลิงก์</span>
                          </>
                        )}
                      </button>
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap"
                      >
                        <span>เปิดไฟล์</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-3">
              {fileReferences.map((file, index) => (
                <div
                  key={file.id}
                  className="rounded-md border border-beige-300 bg-cream-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-beige-200 pb-2">
                    <span className="font-mono text-xs font-medium text-umber-600 tabular-nums">
                      ไฟล์ที่ {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFileReference(file.id)}
                      aria-label={`ลบรายการไฟล์ที่ ${index + 1}`}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 py-1 text-xs font-medium text-umber-600 hover:bg-cream-100 hover:text-[#8C2D19]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ลบ</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-4">
                      <label
                        htmlFor={`file-name-${file.id}`}
                        className="mb-1 block text-xs font-medium text-ink-700"
                      >
                        ชื่อไฟล์เอกสาร <span className="text-umber-600">*</span>
                      </label>
                      <input
                        id={`file-name-${file.id}`}
                        type="text"
                        maxLength={240}
                        value={file.fileName}
                        onChange={(e) =>
                          handleUpdateFileReference(
                            file.id,
                            'fileName',
                            e.target.value,
                          )
                        }
                        placeholder="เช่น คู่มือปฏิบัติงาน_2569.pdf"
                        className="min-h-[38px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-sm text-ink-900"
                      />
                    </div>

                    <div className="md:col-span-5">
                      <label
                        htmlFor={`file-url-${file.id}`}
                        className="mb-1 block text-xs font-medium text-ink-700"
                      >
                        ลิงก์ไฟล์ (เช่น Google Drive URL){' '}
                        <span className="text-umber-600">*</span>
                      </label>
                      <input
                        id={`file-url-${file.id}`}
                        type="url"
                        maxLength={1000}
                        value={file.fileUrl}
                        onChange={(e) =>
                          handleUpdateFileReference(
                            file.id,
                            'fileUrl',
                            e.target.value,
                          )
                        }
                        placeholder="https://drive.google.com/file/d/..."
                        className="min-h-[38px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-sm text-ink-900"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <label
                        htmlFor={`file-notes-${file.id}`}
                        className="mb-1 block text-xs font-medium text-ink-700"
                      >
                        คำอธิบายเพิ่มเติม
                      </label>
                      <input
                        id={`file-notes-${file.id}`}
                        type="text"
                        maxLength={500}
                        value={file.notes}
                        onChange={(e) =>
                          handleUpdateFileReference(
                            file.id,
                            'notes',
                            e.target.value,
                          )
                        }
                        placeholder="เช่น ฉบับปรับปรุงล่าสุด"
                        className="min-h-[38px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-sm text-ink-900"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. External Web Links */}
        <section
          aria-labelledby="section-links"
          className="space-y-4 rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 md:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Link2
                  className="h-4 w-4 text-olive-700"
                  aria-hidden="true"
                />
                <h2
                  id="section-links"
                  className="font-serif text-lg font-semibold text-ink-900"
                >
                  3. ลิงก์ระบบ / เอกสารออนไลน์เพิ่มเติม (ปี พ.ศ.)
                </h2>
              </div>
              <p className="text-xs text-ink-500">
                {isMeetingMinutes
                  ? 'หมวดหมู่รายงานการประชุม: โปรดระบุปี พ.ศ. ตั้งแต่ 2563 ถึงปัจจุบันในทุกรายการ'
                  : 'ลิงก์ระบบสารสนเทศ อินทราเน็ต หรือหน้าเว็บอ้างอิงที่เกี่ยวข้อง'}
              </p>
            </div>

            {!isReadOnly ? (
              <button
                type="button"
                onClick={handleAddLink}
                disabled={savingAction !== null}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-beige-300 bg-cream-50 px-3.5 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-olive-700 hover:text-olive-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>+ เพิ่มลิงก์อ้างอิง</span>
              </button>
            ) : null}
          </div>

          {links.length === 0 ? (
            <p className="rounded-md border border-dashed border-beige-300 bg-cream-50 px-4 py-6 text-center text-xs text-ink-500">
              ยังไม่มีลิงก์อ้างอิงเพิ่มเติมในหมวดหมู่นี้
            </p>
          ) : isReadOnly ? (
            <ul className="divide-y divide-beige-200 rounded-md border border-beige-200 bg-cream-50">
              {links.map((link, index) => (
                <li
                  key={link.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium text-ink-900">
                      <span className="mr-1.5 font-mono text-xs text-umber-600 tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      {link.title} ·{' '}
                      <span className="text-umber-600 tabular-nums">
                        พ.ศ. {link.yearBE}
                      </span>
                    </p>
                    <p className="truncate text-xs text-ink-500">{link.url}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(link.id, link.url)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                    >
                      {copiedId === link.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-olive-700" aria-hidden="true" />
                          <span>คัดลอกแล้ว</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>คัดลอกลิงก์</span>
                        </>
                      )}
                    </button>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-olive-700 bg-olive-700 px-3 py-1.5 text-xs font-medium text-cream-50 hover:bg-olive-800 whitespace-nowrap"
                    >
                      <span>เปิดลิงก์</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="space-y-3">
              {links.map((link, index) => {
                const yearInvalidForMeeting =
                  isMeetingMinutes && link.yearBE < 2563;
                return (
                  <div
                    key={link.id}
                    className="rounded-md border border-beige-300 bg-cream-50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-beige-200 pb-2">
                      <span className="font-mono text-xs font-medium text-umber-600 tabular-nums">
                        ลิงก์ที่ {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveLink(link.id)}
                        aria-label={`ลบลิงก์ที่ ${index + 1}`}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 py-1 text-xs font-medium text-umber-600 hover:bg-cream-100 hover:text-[#8C2D19]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>ลบ</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                      <div className="md:col-span-5">
                        <label
                          htmlFor={`link-title-${link.id}`}
                          className="mb-1 block text-xs font-medium text-ink-700"
                        >
                          ชื่อลิงก์ / หัวข้อ{' '}
                          <span className="text-umber-600">*</span>
                        </label>
                        <input
                          id={`link-title-${link.id}`}
                          type="text"
                          maxLength={200}
                          value={link.title}
                          onChange={(e) =>
                            handleUpdateLink(link.id, 'title', e.target.value)
                          }
                          placeholder="เช่น รายงานการประชุมครั้งที่ 1/2569"
                          className="min-h-[38px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-sm text-ink-900"
                        />
                      </div>

                      <div className="md:col-span-5">
                        <label
                          htmlFor={`link-url-${link.id}`}
                          className="mb-1 block text-xs font-medium text-ink-700"
                        >
                          URL <span className="text-umber-600">*</span>
                        </label>
                        <input
                          id={`link-url-${link.id}`}
                          type="url"
                          maxLength={1000}
                          value={link.url}
                          onChange={(e) =>
                            handleUpdateLink(link.id, 'url', e.target.value)
                          }
                          placeholder="https://..."
                          className="min-h-[38px] w-full rounded-md border border-beige-300 bg-[#FCFBF8] px-3 py-1.5 text-sm text-ink-900"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label
                          htmlFor={`link-year-${link.id}`}
                          className="mb-1 block text-xs font-medium text-ink-700"
                        >
                          ปี พ.ศ.
                        </label>
                        <select
                          id={`link-year-${link.id}`}
                          value={link.yearBE}
                          onChange={(e) =>
                            handleUpdateLink(
                              link.id,
                              'yearBE',
                              Number(e.target.value),
                            )
                          }
                          className={`min-h-[38px] w-full rounded-md border px-2.5 py-1.5 text-sm tabular-nums ${
                            yearInvalidForMeeting
                              ? 'border-[#8C2D19] bg-[#FDF4F2] text-[#8C2D19]'
                              : 'border-beige-300 bg-[#FCFBF8] text-ink-900'
                          }`}
                        >
                          {YEAR_BE_OPTIONS.map((yr) => (
                            <option
                              key={yr}
                              value={yr}
                              disabled={isMeetingMinutes && yr < 2563}
                            >
                              {yr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Notes for Auditor */}
        <section
          aria-labelledby="section-notes"
          className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 md:p-6"
        >
          <label
            id="section-notes"
            htmlFor="cat-notes"
            className="mb-2 block font-serif text-lg font-semibold text-ink-900"
          >
            4. หมายเหตุถึงผู้ตรวจสอบ
          </label>
          <p className="mb-3 text-xs text-ink-500">
            ข้อมูลติดต่อผู้ประสานงาน ข้อชี้แจงเพิ่มเติม หรือข้อจำกัดของเอกสาร
          </p>
          {isReadOnly ? (
            <div className="min-h-[72px] whitespace-pre-wrap rounded-md border border-beige-200 bg-cream-50 p-3.5 text-sm leading-relaxed text-ink-900">
              {notes.trim() || 'ไม่มีหมายเหตุเพิ่มเติม'}
            </div>
          ) : (
            <textarea
              id="cat-notes"
              rows={3}
              maxLength={4000}
              disabled={savingAction !== null}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ระบุหมายเหตุหรือข้อมูลติดต่อเพิ่มเติมสำหรับผู้ตรวจสอบ..."
              className="w-full rounded-md border border-beige-300 bg-cream-50 px-3.5 py-2.5 text-sm leading-relaxed text-ink-900 placeholder:text-ink-500 focus:border-olive-700 focus:outline-none"
            />
          )}
        </section>

        {/* Footer Action Bar & Audit Metadata */}
        <div className="flex flex-col gap-4 border-t border-beige-300 pt-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1 text-xs text-ink-500 tabular-nums">
            <p>
              อัปเดตล่าสุดเมื่อ:{' '}
              <span className="font-medium text-ink-900">
                {formatTimestampBE(submission.updatedAt, {
                  includeTime: true,
                  variant: 'full',
                })}
              </span>{' '}
              โดย{' '}
              <span className="font-medium text-ink-900">
                {submission.updatedBy || '—'}
              </span>
            </p>
          </div>

          {!isReadOnly ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingAction !== null}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-beige-300 bg-[#FCFBF8] px-4 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-olive-700 hover:text-olive-800 disabled:opacity-60 whitespace-nowrap"
              >
                {savingAction === 'draft' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>บันทึกร่าง</span>
              </button>

              <button
                type="button"
                disabled={savingAction !== null}
                onClick={handleRequestSubmit}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-olive-700 bg-olive-700 px-5 py-2 text-xs font-medium text-cream-50 transition-colors hover:bg-olive-800 disabled:opacity-60 whitespace-nowrap"
              >
                {savingAction === 'submit' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>ยืนยันส่งข้อมูล</span>
              </button>
            </div>
          ) : null}
        </div>
      </form>

      {/* Polite Thai Confirmation Modal (replaces window.confirm) */}
      {showConfirmModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 px-4"
        >
          <div className="w-full max-w-md rounded-lg border border-beige-300 bg-[#FCFBF8] p-6 shadow-lg">
            <h3
              id="confirm-submit-title"
              className="font-serif text-xl font-semibold text-ink-900"
            >
              ยืนยันการส่งข้อมูลหมวดหมู่นี้ให้ผู้ตรวจสอบใช่หรือไม่?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              เมื่อยืนยันส่งข้อมูลแล้ว สถานะของหมวดหมู่ “{submission.categoryTitleTh}” จะเปลี่ยนเป็น <strong>ส่งข้อมูลเรียบร้อย</strong> และข้อมูลจะถูกล็อกเพื่อรอการตรวจสอบ
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-beige-200 pt-4">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="min-h-[40px] rounded-md border border-beige-300 bg-cream-50 px-4 py-2 text-xs font-medium text-ink-900 hover:border-umber-500"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSubmit()}
                className="min-h-[40px] rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 hover:bg-olive-800"
              >
                ยืนยันส่งข้อมูล
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
