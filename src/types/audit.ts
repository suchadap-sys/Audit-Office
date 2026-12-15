import type { Timestamp } from 'firebase/firestore';

export enum SubmissionStatus {
  NotStarted = 'ยังไม่เริ่ม',
  InProgress = 'กำลังกรอกข้อมูล',
  DraftSaved = 'บันทึกร่าง',
  Submitted = 'ส่งข้อมูลเรียบร้อย',
}

export enum SubmissionStatusCode {
  NotStarted = 'not_started',
  InProgress = 'in_progress',
  Draft = 'draft',
  Submitted = 'submitted',
}

export enum AuditCategoryId {
  Workflow = 'workflow',
  Applications = 'applications',
  Regulations = 'regulations',
  StrategicPlan = 'strategic_plan',
  MeetingMinutes = 'meeting_minutes',
}

export enum UserRole {
  Admin = 'Admin',
  Auditor = 'Auditor',
  Auditee = 'Auditee',
}

export enum NavSectionId {
  Dashboard = 'dashboard',
  Topics = 'topics',
  Documents = 'documents',
  Workflow = 'workflow',
  AdminUsers = 'admin-users',
  EmptyPreview = 'empty-preview',
}

export type FirestoreRoleCode = 'admin' | 'auditor' | 'auditee';

export interface UserProfileRecord {
  readonly uid: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: FirestoreRoleCode;
  readonly isActive: boolean;
  readonly lastLoginAt: Timestamp | null;
  readonly createdAt: Timestamp | null;
}

export interface ExternalLinkItem {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly yearBE: number;
}

export interface FileReferenceItem {
  readonly id: string;
  readonly fileName: string;
  readonly fileUrl: string;
  readonly notes: string;
}

export interface AuditSubmissionRecord {
  readonly categoryId: AuditCategoryId;
  readonly categoryTitleTh: string;
  readonly status: SubmissionStatusCode;
  readonly description: string;
  readonly links: readonly ExternalLinkItem[];
  readonly fileReferences: readonly FileReferenceItem[];
  readonly notes: string;
  readonly updatedBy: string;
  readonly updatedAt: Timestamp | null;
  readonly submittedAt: Timestamp | null;
}

export interface AuditLogRecord {
  readonly id: string;
  readonly action: string;
  readonly categoryId: string;
  readonly performedBy: string;
  readonly timestamp: Timestamp | null;
}

export interface AuditTopicSample {
  readonly id: string;
  readonly orderLabel: string;
  readonly title: string;
  readonly scopeNote: string;
  readonly timeframeNote?: string;
  readonly sampleStatus: SubmissionStatus;
  readonly sampleUpdatedIso: string | null;
  readonly sampleAttachmentCount: number;
  readonly isDesignSample: true;
}

export interface StatusDefinition {
  readonly status: SubmissionStatus;
  readonly description: string;
  readonly guidance: string;
}

export interface PlannedRoleDefinition {
  readonly role: UserRole;
  readonly thaiTitle: string;
  readonly summary: string;
}

export function statusCodeToThaiLabel(
  code: SubmissionStatusCode,
): SubmissionStatus {
  switch (code) {
    case SubmissionStatusCode.NotStarted:
      return SubmissionStatus.NotStarted;
    case SubmissionStatusCode.InProgress:
      return SubmissionStatus.InProgress;
    case SubmissionStatusCode.Draft:
      return SubmissionStatus.DraftSaved;
    case SubmissionStatusCode.Submitted:
      return SubmissionStatus.Submitted;
  }
}

export function thaiLabelToStatusCode(
  label: SubmissionStatus,
): SubmissionStatusCode {
  switch (label) {
    case SubmissionStatus.NotStarted:
      return SubmissionStatusCode.NotStarted;
    case SubmissionStatus.InProgress:
      return SubmissionStatusCode.InProgress;
    case SubmissionStatus.DraftSaved:
      return SubmissionStatusCode.Draft;
    case SubmissionStatus.Submitted:
      return SubmissionStatusCode.Submitted;
  }
}
