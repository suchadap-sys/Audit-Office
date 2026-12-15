import { Lock, ShieldCheck } from 'lucide-react';
import {
  PLANNED_ROLE_DEFINITIONS,
  SUBMISSION_STATUS_DEFINITIONS,
} from '../../data/sampleTopics';
import { PageHeader } from '../ui/PageHeader';
import { StatusLabel } from '../ui/StatusLabel';

export function WorkflowAndRolesSection() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="โครงสร้างการทำงานที่วางแผนไว้ · Module 1 UI Reference"
        title="สถานะการส่งข้อมูลและบทบาทผู้ใช้งาน"
        description="คำอธิบายสถานะการส่งเอกสารทั้ง 4 สถานะ และบทบาทผู้ใช้งานทั้ง 3 กลุ่มตามขอบเขตของพอร์ทัล เพื่อเตรียมความพร้อมก่อนเชื่อมระบบยืนยันตัวตนและฐานข้อมูลในขั้นตอนถัดไป"
        metaNote="สถานะของระบบ: โครงสร้างส่วนติดต่อผู้ใช้เท่านั้น (ยังไม่เปิดระบบเข้าสู่ระบบและสิทธิ์จริง)"
      />

      {/* Four Planned Statuses */}
      <section aria-labelledby="statuses-heading" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="statuses-heading"
            className="font-serif text-xl font-semibold text-ink-900"
          >
            สถานะการส่งเอกสารทั้ง 4 สถานะ
          </h2>
          <p className="text-sm text-ink-700">
            ลำดับสถานะการดำเนินการสำหรับแต่ละหัวข้อเอกสารโดยไม่มีขั้นตอนอนุมัติหรือตีกลับเพิ่มเติม
          </p>
        </div>

        <div className="divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
          {SUBMISSION_STATUS_DEFINITIONS.map((item, index) => (
            <div
              key={item.status}
              className="grid grid-cols-1 gap-3 p-5 md:grid-cols-12 md:items-center md:gap-6"
            >
              <div className="flex items-center gap-3 md:col-span-4">
                <span className="font-mono text-xs tabular-nums text-umber-600">
                  0{index + 1}
                </span>
                <StatusLabel status={item.status} />
              </div>
              <div className="space-y-1 md:col-span-8">
                <p className="text-sm font-medium text-ink-900">
                  {item.description}
                </p>
                <p className="text-xs leading-relaxed text-ink-500">
                  {item.guidance}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Three Planned Roles */}
      <section aria-labelledby="roles-heading" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="roles-heading"
            className="font-serif text-xl font-semibold text-ink-900"
          >
            บทบาทผู้ใช้งานที่วางแผนไว้ (3 บทบาท)
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-500">
            <ShieldCheck className="h-3.5 w-3.5 text-olive-700" aria-hidden="true" />
            <span>การกำหนดสิทธิ์จริงจะเปิดใช้งานในขั้นตอนถัดไป</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANNED_ROLE_DEFINITIONS.map((roleItem) => (
            <article
              key={roleItem.role}
              className="flex flex-col justify-between rounded-lg border border-beige-300 bg-[#FCFBF8] p-5"
            >
              <div className="space-y-2">
                <p className="font-mono text-xs text-umber-600">
                  {roleItem.role}
                </p>
                <h3 className="font-serif text-lg font-semibold text-ink-900">
                  {roleItem.thaiTitle}
                </h3>
                <p className="text-sm leading-relaxed text-ink-700">
                  {roleItem.summary}
                </p>
              </div>

              <div className="mt-5 border-t border-beige-200 pt-3">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex min-h-[36px] w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-md border border-beige-300 bg-cream-100 px-3 py-1.5 text-xs font-medium text-ink-500 opacity-75"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>จะเปิดใช้งานในขั้นตอนถัดไป</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
