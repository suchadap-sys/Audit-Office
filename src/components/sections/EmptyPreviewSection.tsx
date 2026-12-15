import { NavSectionId } from '../../types/audit';
import { EmptyState } from '../ui/EmptyState';
import { PageHeader } from '../ui/PageHeader';

interface EmptyPreviewSectionProps {
  readonly onReturnToDashboard: (section: NavSectionId) => void;
}

export function EmptyPreviewSection({
  onReturnToDashboard,
}: EmptyPreviewSectionProps) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="ส่วนประกอบ UI มาตรฐาน · Empty State"
        title="ตัวอย่างการแสดงผลเมื่อยังไม่มีรายการ"
        description="หน้าจอตัวอย่างสำหรับสถานะที่ยังไม่มีข้อมูลหรือยังไม่พบรายการเอกสาร เพื่อให้ผู้ใช้งานเข้าใจขั้นตอนถัดไปได้อย่างชัดเจน"
      />

      <EmptyState
        title="ยังไม่มีรายการเอกสารที่ส่งเข้ามาในระบบ"
        description="เมื่อเปิดใช้งานระบบยืนยันตัวตนและเชื่อมฐานข้อมูลในขั้นตอนถัดไป รายการเอกสารทั้ง 5 หัวข้อและประวัติการส่งจะปรากฏในหน้านี้"
        secondaryNote="สถานะปัจจุบัน: Module 1 (UI Foundation Only) · ไม่มีการบันทึกข้อมูลจริง"
        actionLabel="กลับไปหน้าภาพรวมหัวข้อ"
        onAction={() => onReturnToDashboard(NavSectionId.Dashboard)}
      />
    </div>
  );
}
