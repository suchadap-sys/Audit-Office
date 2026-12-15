# Module 1 — Foundation & UI Design

**Use in Google AI Studio → Build → New App**

> This is a new project prompt. Build only the frontend foundation and visual structure. Do not connect Firebase yet.

```text
You are building the frontend foundation for a Thai-language internal audit document portal named "BU Audit Document Portal".

OBJECTIVE
Create a polished, responsive React application shell and UI foundation that follows the approved project brief. This module is UI-only. Do not implement authentication, Firestore, file uploads, or real submission persistence.

CONTEXT
- Product: BU Audit Document Portal for an internal university audit-document process.
- Frontend: React.
- Hosting target: Netlify, with source code maintained in GitHub.
- Language: Thai.
- Date convention: Buddhist Era (พ.ศ.) whenever dates are displayed.
- Visual direction: "Verdeo Atelier" / Minimalist Editorial.
- Main user roles planned for later modules: Admin, Auditor, Auditee.
- Main submission states planned for later modules:
  1. ยังไม่เริ่ม
  2. กำลังกรอกข้อมูล
  3. บันทึกร่าง
  4. ส่งข้อมูลเรียบร้อย

SCOPE
Build:
1. A clean React app structure suitable for later Firebase integration and Netlify deployment.
2. A responsive application shell with:
   - Brand/title area: BU Audit Document Portal
   - Primary navigation with Thai labels
   - Main content area
   - User-profile placeholder area clearly marked as a non-functional UI placeholder
3. A dashboard landing page layout with:
   - Page heading and short explanatory text in Thai
   - Summary area for topic progress, using clearly labeled static design samples only
   - A topic list/table for the five initial topics:
     - Workflow / คู่มือ
     - โปรแกรมประยุกต์
     - ระเบียบข้อบังคับ
     - แผนกลยุทธ์ / แผนปฏิบัติงาน
     - รายงานการประชุม
   - A clear visual treatment for the four planned statuses:
     - ยังไม่เริ่ม
     - กำลังกรอกข้อมูล
     - บันทึกร่าง
     - ส่งข้อมูลเรียบร้อย
4. Reusable UI components for page title, navigation item, status label, topic row/card, and empty state.
5. Responsive layouts for desktop, tablet, and mobile.
6. Accessible labels, semantic structure, keyboard focus visibility, and sensible color contrast.

VISUAL DESIGN
- Use a warm palette: cream, beige, olive green, and light brown.
- Use generous whitespace and a calm editorial layout.
- Use restrained rounded/organic shapes; avoid excessive cards, borders, shadows, and nested panels.
- Use refined serif styling for selected headings and a highly readable sans-serif for Thai body text.
- Choose a Thai font with good legibility. Use a reliable web-safe/system fallback if an external font cannot be loaded.
- Keep the interface simple, professional, and suitable for university administrative work.
- Do not imitate or reproduce a brand logo unless an asset is supplied. Use a simple text wordmark instead.

FUNCTIONAL BOUNDARIES
- This module is UI foundation only.
- Do not add Firebase packages or Firebase configuration.
- Do not implement Google Sign-In.
- Do not create Firestore collections or write database rules.
- Do not implement real file upload, Google Drive, or storage.
- Do not create fake buttons that claim to save, submit, upload, sign in, or manage users.
- If a control is shown to communicate a future feature, make it visibly disabled or label it "จะเปิดใช้งานในขั้นตอนถัดไป".
- Static sample counts/statuses must be clearly identified in code as design/demo data and must not be represented as live records.
- Do not add approval/rejection workflow states or extra roles.

PRESERVE AND IMPLEMENTATION RULES
- Use React and keep the project compatible with a standard Netlify build.
- Keep components small and reusable.
- Do not introduce an unnecessary UI framework or backend.
- Do not add paid services or services requiring a credit card.
- Do not invent university-specific content, logos, or policies.
- Keep all user-facing text in Thai, except the product name and technical labels where appropriate.
- Do not claim the application is production-ready; this is the first UI foundation module.

OUT OF SCOPE
- Authentication and authorization
- User administration
- Firestore schema and integration
- File upload and storage
- Actual save-draft or submit operations
- Email notifications
- AI/Gemini features
- Reports/export
- Netlify deployment configuration beyond keeping the app build-compatible

DEFINITION OF DONE
- The React app starts and renders without runtime or build errors.
- The dashboard shell and topic overview are visible.
- All five topic labels and four status labels are represented accurately.
- Desktop and mobile layouts are usable without horizontal overflow.
- Thai text is readable and dates, if shown, use พ.ศ.
- No non-functional control falsely claims to perform a real operation.
- No Firebase, storage, or secret configuration has been added.
- Only files needed for this module have been created or changed.
```

## How to test

1. เปิด Preview ใน Google AI Studio แล้วตรวจว่าหน้า Dashboard แสดงผลได้
2. ตรวจชื่อหัวข้อทั้ง 5 รายการ และสถานะทั้ง 4 รายการว่าถูกต้อง
3. ปรับหน้าจอให้แคบแบบมือถือ ตรวจว่าเมนูและเนื้อหาไม่ล้นจอ
4. ตรวจว่าข้อความภาษาไทยอ่านง่าย และวันที่ใช้ พ.ศ. หากมีการแสดงวันที่
5. ทดลองกดเฉพาะเมนูหรือปุ่มที่เปิดใช้งานได้จริง หากเป็นฟังก์ชันที่ยังไม่ทำ ต้องแสดงว่าไม่พร้อมใช้งาน ไม่แสดงข้อความว่าบันทึกหรือส่งสำเร็จ

หากพบปัญหา ให้ส่งข้อความ error ที่แสดง หรือภาพหน้าจอพร้อมบอกว่าพบในขั้นตอนใด
