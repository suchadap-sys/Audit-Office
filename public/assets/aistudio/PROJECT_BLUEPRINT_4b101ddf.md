# PROJECT BLUEPRINT — BU Audit Document Portal

> Version: 1.0  
> Status: Designed — pending implementation and validation  
> Date: 15 December 2026

## 1. Goal and MVP

Build a responsive internal web portal for the Bangkok University audit-document submission process. Auditees can enter requested information by topic and attach supporting documents. Auditors can review submitted information and documents without editing them. Administrators manage user access.

The application must be deployable through Netlify connected to GitHub. It must use the approved free-tier architecture and must not require the user to add a credit card.

### MVP scope

- Thai-language interface with Buddhist Era (พ.ศ.) date display.
- Google Sign-In for approved university users.
- Three roles: Admin, Auditor, Auditee.
- Topic-based submission and document viewing.
- Four submission states:
  1. ยังไม่เริ่ม
  2. กำลังกรอกข้อมูล
  3. บันทึกร่าง
  4. ส่งข้อมูลเรียบร้อย
- Responsive dashboard and topic progress overview.
- Access control enforced by Firestore Security Rules, subject to verification against the user's supplied `firestore.rules` file.

## 2. Users and Security

**Security level: Level 2 — Team/Internal**

| Role | Permissions |
|---|---|
| Admin | Manage approved users and assign roles |
| Auditor | Read and review submitted information and documents; read-only |
| Auditee | Enter and update their own assigned information, save drafts, and submit |

Only known and authorized users should access the application. The interface must not be treated as the security boundary: Firestore Security Rules must enforce authorization.

**Important dependency:** The exact `firestore.rules` file has not yet been available for inspection in this conversation. Do not write, replace, or modify it. Before implementing authentication, role management, or Firestore reads/writes, inspect the user's exact rules file and verify that the intended roles, collections, and operations are compatible. If incompatible, stop and report the mismatch; do not silently change the rules.

## 3. Workflow and States

Each topic/submission follows these states:

| State | Meaning |
|---|---|
| ยังไม่เริ่ม | No work has been started |
| กำลังกรอกข้อมูล | The auditee is currently entering information |
| บันทึกร่าง | The auditee has saved work without submitting |
| ส่งข้อมูลเรียบร้อย | The auditee has completed and submitted the information |

Do not add approval/rejection states or extra workflow steps unless the user later requests them.

## 4. Information Topics

Initial topic list to confirm against the final audit request:

1. Workflow / คู่มือ
2. โปรแกรมประยุกต์
3. ระเบียบข้อบังคับ
4. แผนกลยุทธ์ / แผนปฏิบัติงาน
5. รายงานการประชุม — from พ.ศ. 2563 to the present

The portal should group entries and supporting-document metadata by topic. The detailed fields required within each topic remain to be finalized from the audit request.

## 5. Feature Priorities

### MUST HAVE
- Google Sign-In for authorized users.
- Role-aware access for Admin, Auditor, and Auditee.
- Topic-based data entry and document submission.
- Draft saving and final submission.
- Read-only auditor experience.
- Clear status display.
- Thai language and พ.ศ. dates.
- Responsive layout.
- Secure Firestore access that matches the unchanged supplied rules.

### SHOULD HAVE
- Dashboard showing completion by topic and unit.
- Search and filtering of submitted records.
- Submission timestamps and last-updated timestamps.

### COULD HAVE
- Exportable summary reports, if required and feasible within the approved free services.

### LATER
- Email notifications, automated reminders, and external integrations. These require separate design and approval; do not include in the first implementation module.

## 6. Data Model — Proposed, Not Yet Approved for Implementation

The following is a conceptual starting point only. Final collection names, fields, ownership model, and permitted operations must be checked against the exact `firestore.rules` file before Module 3 or any live Firestore integration.

Potential entities:
- `users`: Firebase Auth UID, email, display name, role, active status, created/updated timestamps.
- `topics`: stable topic identifier, Thai title, display order, active status.
- `submissions`: topic reference, auditee/unit reference, owner UID, status, content fields, created/updated/submitted timestamps.
- `documents`: submission reference, topic reference, file name, MIME type, file size, storage provider, external file identifier or URL, uploader UID, created timestamp.

Design principles:
- Keep documents and submissions as separate records where appropriate.
- Include ownership and status fields needed for authorization and querying.
- Avoid storing large files or Base64 file content in Firestore.
- Avoid full-collection reads and unnecessary realtime listeners.
- Do not create these collections until the rules compatibility check is complete.

## 7. Authentication

- Use Firebase Authentication with Google Sign-In.
- Restrict access to known/approved university users.
- Roles: `admin`, `auditor`, `auditee` (role strings are provisional until rules inspection).
- Never trust a role value supplied only by the browser.
- Never put secret keys or credentials in frontend code or Firestore. Firebase web configuration is not a secret, but must still be configured correctly.

## 8. Firebase and File Strategy

### Firebase
- Firebase plan: Spark (free).
- Use Firebase Authentication and Cloud Firestore only within the approved free-tier scope.
- Firestore database location: **`asia-southeast1` (Singapore)**.
- Firestore location is a one-time decision and cannot be changed after database creation. Verify the selected location in the Firebase console immediately before creating the database.
- Do not use Cloud Functions, Cloud Run, or Firebase Cloud Storage unless the user explicitly approves a change in cost/platform requirements.

### File uploads — decision pending
The user requires supporting-file uploads, but has not yet approved a storage provider. Firebase Storage must not be assumed available under this project's no-billing constraint.

Possible direction for evaluation: Google Drive for file bytes, with only file metadata and a Drive file identifier stored in Firestore. This is **not approved yet**. Before implementing upload, confirm the Drive ownership/access model and whether a Google Apps Script Web App is acceptable. At Level 2, any Apps Script endpoint that performs an action must verify the caller's Firebase ID token, validate inputs, and apply volume limits. Check current Apps Script quotas rather than assuming capacity.

Do not implement fake upload controls or claim that a file has been uploaded when no storage integration exists.

## 9. UI and Design Direction

Reference direction: “Verdeo Atelier” / Minimalist Editorial.

- Warm cream, beige, olive green, and light brown palette.
- Minimalist editorial composition with generous whitespace.
- Rounded/organic shapes used sparingly.
- Refined serif headings paired with readable sans-serif body text.
- Simple navigation, clear hierarchy, and minimal nesting.
- Thai-friendly typography with good readability.
- Responsive behavior for desktop, tablet, and mobile.
- Accessibility basics: adequate contrast, visible focus states, labels, and keyboard navigation.

## 10. Technology and Deployment

- Frontend: React.
- Authentication and database: Firebase Authentication + Cloud Firestore on Spark.
- Repository: GitHub.
- Hosting/deployment: Netlify connected to GitHub.
- No service that requires the user to add a credit card without explicit approval.
- Do not switch hosting to Firebase Hosting; Netlify is the selected host.

## 11. AI Features and Integrations

No in-app Gemini/AI feature has been requested. Do not add AI functionality.

No Gmail, Calendar, Sheets, or other integration is approved at this stage.

## 12. Decisions Log

| Decision | Current decision |
|---|---|
| Application | BU Audit Document Portal |
| Frontend | React |
| Authentication | Google Sign-In via Firebase Auth |
| Database | Cloud Firestore |
| Firebase plan | Spark / free |
| Firestore location | `asia-southeast1` (Singapore), confirmed |
| Hosting | Netlify |
| Source control | GitHub |
| Security | Level 2 — Team/Internal |
| Roles | Admin, Auditor, Auditee |
| Submission states | Four states listed in Section 3 |
| Language/date | Thai / Buddhist Era |
| Security rules | Use user's `firestore.rules` unchanged; file not yet inspected |
| File storage | Pending user decision; no upload implementation until resolved |
| Visual style | Verdeo Atelier / Minimalist Editorial |

## 13. Milestone Plan

1. **Module 1 — Foundation & UI Design:** React application shell, visual system, responsive navigation, and page layouts. No live authentication or database writes.
2. **Module 2 — Authentication & User Access:** Google Sign-In and role-aware routing, only after rules and access model are verified.
3. **Module 3 — Firestore Data & Security:** finalize schema and integrate Firestore only after reviewing the unchanged `firestore.rules`.
4. **Module 4 — Topic Forms & Draft Workflow:** topic-specific forms, validation, draft saving, and status transitions.
5. **Module 5 — Document Storage & Submission:** implement only after the file-storage provider and access model are approved.
6. **Module 6 — Auditor Review & Document Management:** read-only review and topic-based retrieval.
7. **Module 7 — Dashboard & Progress:** completion overview, search, and filters.
8. **Module 8 — Deployment & Final QA:** Netlify/GitHub deployment and audit-only final checks.

## 14. Open Dependencies / Stop Conditions

- Obtain and inspect the exact `firestore.rules` file. It must remain unchanged.
- Confirm the detailed fields required for each audit topic before building the forms.
- Approve a file-storage approach before implementing uploads.
- Confirm the university email/domain restriction approach before enabling real user access.
- Before creating Firestore, verify `asia-southeast1` one final time in the Firebase console.

Do not silently resolve these dependencies by inventing rules, permissions, fields, or storage behavior.
