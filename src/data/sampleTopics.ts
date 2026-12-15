import {
  AuditTopicSample,
  PlannedRoleDefinition,
  StatusDefinition,
  SubmissionStatus,
  UserRole,
} from '../types/audit';

/**
 * STATIC DESIGN SAMPLE DATA ONLY — NOT LIVE RECORDS.
 * Used exclusively in Module 1 (UI Foundation) to demonstrate layout,
 * typography, status treatments, and Buddhist Era (พ.ศ.) date display.
 * No Firestore or persistent storage is connected in this module.
 */
export const STATIC_DESIGN_PORTAL_DATE_ISO = '2026-12-15';

export const STATIC_DESIGN_SAMPLE_TOPICS: readonly AuditTopicSample[] = [
  {
    id: 'topic-workflow-manual',
    orderLabel: '01',
    title: 'Workflow / คู่มือ',
    scopeNote: 'ขั้นตอนการปฏิบัติงานและคู่มือมาตรฐานประจำหน่วยงาน',
    sampleStatus: SubmissionStatus.Submitted,
    sampleUpdatedIso: '2026-12-12',
    sampleAttachmentCount: 3,
    isDesignSample: true,
  },
  {
    id: 'topic-applications',
    orderLabel: '02',
    title: 'โปรแกรมประยุกต์',
    scopeNote: 'ระบบสารสนเทศและโปรแกรมประยุกต์ที่ใช้งานภายในหน่วยงาน',
    sampleStatus: SubmissionStatus.DraftSaved,
    sampleUpdatedIso: '2026-12-14',
    sampleAttachmentCount: 2,
    isDesignSample: true,
  },
  {
    id: 'topic-regulations',
    orderLabel: '03',
    title: 'ระเบียบข้อบังคับ',
    scopeNote: 'ประกาศ ข้อบังคับ และแนวปฏิบัติที่เกี่ยวข้องกับการดำเนินงาน',
    sampleStatus: SubmissionStatus.InProgress,
    sampleUpdatedIso: '2026-12-15',
    sampleAttachmentCount: 1,
    isDesignSample: true,
  },
  {
    id: 'topic-strategic-plan',
    orderLabel: '04',
    title: 'แผนกลยุทธ์ / แผนปฏิบัติงาน',
    scopeNote: 'แผนกลยุทธ์ แผนปฏิบัติการประจำปี และตัวชี้วัดที่เกี่ยวข้อง',
    sampleStatus: SubmissionStatus.NotStarted,
    sampleUpdatedIso: null,
    sampleAttachmentCount: 0,
    isDesignSample: true,
  },
  {
    id: 'topic-meeting-minutes',
    orderLabel: '05',
    title: 'รายงานการประชุม',
    scopeNote: 'เอกสารรายงานการประชุมที่เกี่ยวข้องกับการกำกับและติดตามงาน',
    timeframeNote: 'ตั้งแต่ พ.ศ. 2563 – ปัจจุบัน',
    sampleStatus: SubmissionStatus.InProgress,
    sampleUpdatedIso: '2026-12-11',
    sampleAttachmentCount: 4,
    isDesignSample: true,
  },
];

export const SUBMISSION_STATUS_DEFINITIONS: readonly StatusDefinition[] = [
  {
    status: SubmissionStatus.NotStarted,
    description: 'ยังไม่ได้เริ่มกรอกข้อมูลหรือแนบเอกสารในหัวข้อนี้',
    guidance: 'ผู้รับตรวจสามารถเปิดแบบฟอร์มเมื่อระบบเปิดใช้งานจริงในขั้นตอนถัดไป',
  },
  {
    status: SubmissionStatus.InProgress,
    description: 'ผู้รับตรวจกำลังดำเนินการกรอกข้อมูลและจัดเตรียมเอกสารประกอบ',
    guidance: 'ข้อมูลอยู่ระหว่างการจัดทำและยังไม่ได้บันทึกร่างฉบับล่าสุด',
  },
  {
    status: SubmissionStatus.DraftSaved,
    description: 'ผู้รับตรวจบันทึกข้อมูลร่างไว้แล้ว แต่ยังไม่ได้ยืนยันส่งข้อมูล',
    guidance: 'สามารถกลับมาแก้ไขและตรวจสอบความครบถ้วนก่อนส่งได้',
  },
  {
    status: SubmissionStatus.Submitted,
    description: 'ผู้รับตรวจดำเนินการกรอกข้อมูลและส่งเอกสารครบถ้วนเรียบร้อยแล้ว',
    guidance: 'ผู้ตรวจสอบสามารถเข้าดูข้อมูลและเอกสารประกอบแบบอ่านอย่างเดียว',
  },
];

export const PLANNED_ROLE_DEFINITIONS: readonly PlannedRoleDefinition[] = [
  {
    role: UserRole.Admin,
    thaiTitle: 'ผู้ดูแลระบบ (Admin)',
    summary: 'จัดการรายชื่อผู้ใช้งานที่ได้รับอนุญาตและกำหนดสิทธิ์ตามบทบาท',
  },
  {
    role: UserRole.Auditor,
    thaiTitle: 'ผู้ตรวจสอบ (Auditor)',
    summary: 'เรียกดูและตรวจสอบข้อมูลรวมถึงเอกสารที่ส่งเข้ามาแบบอ่านอย่างเดียว',
  },
  {
    role: UserRole.Auditee,
    thaiTitle: 'ผู้รับการตรวจสอบ (Auditee)',
    summary: 'กรอกข้อมูลตามหัวข้อที่ได้รับมอบหมาย บันทึกร่าง และส่งข้อมูล',
  },
];
