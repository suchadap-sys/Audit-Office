# MODULE_2.md — Authentication & User Access

> Project: BU Audit Document Portal  
> Module: 2 of 8  
> Status: Designed — implementation pending prerequisite verification  
> Prompt language: English  
> User instructions and testing: Thai

## ก่อนเริ่ม Module 2

1. บันทึก Checkpoint/Restore Point ใน Google AI Studio หรือ Sync โค้ดขึ้น GitHub ก่อนทุกครั้ง
2. ใช้โปรเจกต์ React เดิมจาก Module 1 เท่านั้น
3. เตรียมไฟล์ `firestore.rules` ฉบับที่ต้องการใช้จริงและอัปโหลดให้ตรวจสอบก่อนเริ่มส่วนกำหนดสิทธิ์

**ข้อจำกัดสำคัญ:** Blueprint ระบุให้ใช้ `firestore.rules` ของผู้ใช้ตามเดิมและห้ามแก้ไข แต่ขณะจัดทำเอกสารนี้ยังไม่มีไฟล์จริงให้ตรวจสอบ ดังนั้น Module นี้กำหนดให้ AI Studio ตรวจสอบไฟล์ก่อน หากไม่พบไฟล์หรือกฎไม่รองรับการควบคุมสิทธิ์ที่ต้องการ ให้หยุดการเชื่อมต่อระบบสิทธิ์และรายงานสิ่งที่ขาด ห้ามสร้างกฎใหม่ ห้ามแก้ไฟล์กฎ และห้ามทำระบบที่แสดงผลเหมือนปลอดภัยทั้งที่ยังไม่ได้บังคับสิทธิ์จริง

## Use in Google AI Studio → Build → Existing App

```text
Modify the existing project. Do not create a new project.

You are continuing the existing React application "BU Audit Document Portal".
Implement Module 2 — Authentication & User Access, while preserving the existing Module 1 UI and all approved architecture decisions.

OBJECTIVE
Add Google Sign-In using Firebase Authentication and establish a secure, role-aware application access flow for the three approved roles:
- Admin
- Auditor
- Auditee

This is a Level 2 — Team/Internal application. Authentication confirms who the user is; authorization determines what the user is allowed to access. Do not treat frontend-only route hiding as security.

APPROVED PROJECT CONTEXT
- Frontend: existing React project.
- Authentication: Firebase Authentication with Google provider.
- Firebase plan: Spark (free).
- Database: Cloud Firestore, planned for asia-southeast1 (Singapore).
- Hosting: Netlify, connected to GitHub.
- Language: Thai.
- Date convention: Buddhist Era (พ.ศ.).
- Roles:
  - Admin: manage authorized users and assign roles.
  - Auditor: read and review information/documents; read-only.
  - Auditee: enter and update their own assigned information, save drafts, and submit.
- Do not change the approved stack, hosting, project name, visual direction, or role definitions.

MANDATORY PREREQUISITE CHECK — DO THIS FIRST
1. Inspect the existing project files and identify the current React entry points, routing approach, installed dependencies, and existing UI components.
2. Locate the exact user-provided `firestore.rules` file in the project or supplied project files.
3. Read and assess the rules without editing them.
4. Check whether the existing rules actually support:
   - authenticated-user checks;
   - restricting access to known/approved users;
   - retrieving a user's role safely;
   - the Admin, Auditor, and Auditee role distinctions;
   - preventing Auditors from writing protected application data;
   - restricting Auditees to their own assigned records, where applicable.
5. Do not assume collection names, role document paths, field names, or authorization logic. Derive them only from the actual rules file and existing approved project artifacts.

STOP CONDITION
If `firestore.rules` is missing, unreadable, or incompatible with the required roles/access model:
- Do not implement role-based access as if it were secure.
- Do not create, replace, or modify `firestore.rules`.
- Do not invent a role collection, role field, allowlist collection, or admin bootstrap process.
- Do not enable unrestricted access to the application or its data.
- Keep the current Module 1 UI intact.
- Report exactly which file or rule behavior is missing/incompatible and ask the user for the required decision or file.
- Do not claim Module 2 is complete.

If the rules are present and compatible, continue only with the implementation that those rules actually authorize.

SCOPE — ONLY IF PREREQUISITES PASS

A. Firebase Authentication setup
- Add the Firebase client SDK only if it is not already installed.
- Use the existing project configuration pattern.
- Implement Google provider sign-in and sign-out.
- Use Firebase's supported popup or redirect flow appropriate to the current app environment.
- Handle popup cancellation, blocked popup, redirect result, and authentication errors clearly.
- Do not place service-account credentials, private keys, server secrets, or other secret credentials in frontend code.
- Firebase web configuration may be read from environment variables/configuration, but do not misrepresent it as a secret.
- Do not add Cloud Functions, Cloud Run, Firebase Storage, or any service requiring a billing upgrade.

B. Approved-user access
- Enforce the approved-user access method only if it is supported by the inspected rules and confirmed project configuration.
- Do not guess the Bangkok University email domain.
- Do not invent an email allowlist or silently allow every Google account.
- If the approved domain or exact user allowlist is not defined, stop before enabling production access and report that the authorized-user policy needs confirmation.
- A user who signs in but is not authorized must see a Thai access-denied screen and must not reach protected application pages or data.

C. Role-aware navigation and routing
- Resolve the signed-in user's role using only the trusted mechanism supported by the inspected rules and existing project design.
- Do not trust a role supplied from localStorage, URL parameters, editable client state, or user-controlled form input.
- Admin:
  - Show the user-management entry only if the underlying authorized capability exists.
  - Do not implement user/role writes unless the rules explicitly permit the operation.
- Auditor:
  - Provide read-only navigation and page access.
  - Do not show active edit, save, submit, or delete actions.
- Auditee:
  - Show the submission-related navigation intended for the auditee.
  - Do not expose admin-only or auditor-only functions.
- If a user's role is absent, unknown, or cannot be verified, fail closed: show an access/role error and do not grant a default role.

D. Session handling
- Show a clear loading state while Firebase restores the authentication session and the role/access decision is being resolved.
- Show the signed-in user's available profile information only when provided by Firebase or the trusted role source.
- Add sign-out.
- On sign-out, clear protected client state and return to the signed-out screen.
- Handle expired or invalid sessions without exposing protected content.
- Avoid unnecessary auth listeners and clean up subscriptions correctly.

E. Thai user interface
- Preserve the existing Module 1 visual style: warm cream, beige, olive green, light brown, editorial typography, and restrained rounded shapes.
- Add clear Thai labels for:
  - เข้าสู่ระบบด้วย Google
  - กำลังตรวจสอบสิทธิ์...
  - ออกจากระบบ
  - ไม่มีสิทธิ์เข้าใช้งาน
  - ไม่พบข้อมูลบทบาทผู้ใช้
  - เกิดข้อผิดพลาดในการเข้าสู่ระบบ
- Keep responsive behavior and accessibility, including keyboard focus and accessible button labels.

VALIDATION AND SECURITY
- Do not grant access based only on successful Google Sign-In.
- Do not store passwords, access tokens, ID tokens, or secrets in localStorage or Firestore.
- Do not rely on hidden buttons or frontend route guards as the only security enforcement.
- Do not weaken or change Firestore rules.
- Do not create an unrestricted fallback when role lookup fails.
- Do not expose Firebase configuration values that are not intended for browser use.
- Keep errors understandable to users; avoid displaying raw sensitive tokens or credentials.

LOADING / EMPTY / ERROR / SUCCESS STATES
Provide explicit UI states for:
- Signed out.
- Signing in.
- Authentication session loading.
- Signed in but authorization is being checked.
- Authorized user with verified role.
- Signed in but not approved.
- Role missing or invalid.
- Authentication/provider error.
- Sign-out in progress.

PRESERVE
- Preserve all Module 1 pages, styling, responsive layout, and reusable components.
- Preserve React and Netlify compatibility.
- Preserve the four submission statuses exactly:
  ยังไม่เริ่ม, กำลังกรอกข้อมูล, บันทึกร่าง, ส่งข้อมูลเรียบร้อย.
- Preserve the five topic labels already present in the UI.
- Do not rename existing routes, components, or files unless technically necessary; if a change is necessary, explain it.
- Do not rewrite unrelated code.
- Do not implement Firestore submission data, file uploads, or the next modules in this task.

OUT OF SCOPE
- Creating or modifying `firestore.rules`.
- Designing or creating Firestore collections not already verified against the rules.
- Topic forms, draft persistence, document uploads, Google Drive integration.
- Admin user-management writes unless explicitly authorized by the inspected rules.
- Email notifications, Apps Script, Gemini/AI features.
- Reports, exports, and dashboard data integration.
- Deployment or production launch.

DEFINITION OF DONE
Only consider the module implemented if all applicable conditions below are met:
1. The exact existing rules file was inspected and left unchanged.
2. The approved-user policy is explicitly configured and supported by the inspected rules.
3. Google Sign-In and sign-out work without exposing secrets.
4. Unknown or unauthorized users are denied access.
5. The user's role is resolved through the trusted mechanism supported by the rules.
6. Admin, Auditor, and Auditee receive only their permitted navigation and UI actions.
7. Authentication and role-loading/error states are handled.
8. Existing Module 1 UI remains intact.
9. The React project builds without errors.
10. No paid service or billing-required service was introduced.

If any prerequisite is not met, report the module as blocked or partially implemented, not complete. Do not claim security has been verified merely because the UI appears correct.
```

## วิธีทดสอบ (How to test)

ให้ทดสอบหลังจาก AI Studio ทำงานเสร็จ และเฉพาะกรณีที่ตรวจสอบ `firestore.rules` ผ่านแล้ว

1. เปิด Preview แล้วตรวจว่าผู้ที่ยังไม่เข้าสู่ระบบเห็นหน้าเข้าสู่ระบบภาษาไทย
2. ทดลอง Google Sign-In ด้วยบัญชีที่ได้รับอนุญาต → ควรเข้าสู่ระบบและแสดงบทบาทที่ตรวจสอบได้
3. ทดลองบัญชี Google ที่ไม่ได้รับอนุญาต → ควรถูกปฏิเสธและไม่เห็นหน้าข้อมูลภายใน
4. ทดสอบบัญชี Auditor → ควรเห็นเฉพาะการเรียกดู และไม่มีปุ่มแก้ไข/บันทึก/ส่งข้อมูล
5. ทดสอบบัญชี Auditee และ Admin → ตรวจว่าเมนูตรงกับสิทธิ์ที่กำหนดจริง
6. กดออกจากระบบ → ควรกลับสู่หน้าลงชื่อเข้าใช้ และไม่สามารถย้อนกลับไปเห็นหน้าข้อมูลที่ต้องจำกัดสิทธิ์ได้

หากขั้นตอนใดไม่ผ่าน ให้เก็บข้อความ Error หรือภาพ Console และแจ้งว่าทดสอบด้วยบทบาทใด

## เงื่อนไขก่อนเดินหน้า Module 3

- ผู้ใช้ต้องทดสอบ Module 2 และแจ้งผลก่อน
- ต้องตรวจสอบ `firestore.rules` ฉบับจริงและยืนยันว่าไม่ถูกแก้ไข
- หาก Module 2 ยังติดเงื่อนไขเรื่องกฎหรือรายชื่อผู้ใช้ ให้แก้เฉพาะจุดที่ติดก่อน ห้ามข้ามไปสร้างระบบข้อมูลจริง
