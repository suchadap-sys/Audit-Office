# Security Specification — BU Audit Document Portal (Module 3)

## 1. Data Invariants
1. **Verified Identity**: All reads and writes require a verified Google Auth account (`request.auth.token.email_verified == true`).
2. **Allowlist-Only Access & Non-Escalating User Sync**: Access is governed by `/authorized_users/{currentEmail()}` (`active == true`) and bootstrap admin `suchada.p@bu.ac.th`. When syncing `/users/{uid}`, `role` must equal `trustedRole()` derived from `authorized_users`, preventing self-assigned privilege escalation.
3. **PII Isolation**: Only the profile owner (`uid == request.auth.uid` / `emailId == currentEmail()`) or `isAdmin()` may read individual user records; `list` on `authorized_users` and `users` is restricted to `isAdmin()`.
4. **Auditor Strict Read-Only**: `Auditor` can read `audit_submissions` and `audit_logs`, and is denied all create, update, and delete operations across all collections.
5. **Submission Integrity & Terminal Lock**: `audit_submissions` documents are keyed by the 5 canonical category IDs, validate bounded `links` and `fileReferences` arrays (max 50 each), require `updatedBy == currentEmail()` and `updatedAt == request.time`, and block `Auditee` mutations once `status == 'submitted'` (only `Admin` can unlock/modify submitted records).
6. **Append-Only Audit Logs**: `audit_logs` can only be created by `Auditee` or `Admin` with `performedBy == currentEmail()` and `timestamp == request.time`, and cannot be updated or deleted by anyone.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/audit_submissions/workflow`.
2. Non-allowlisted Google user creating `/users/{uid}` with `role: 'admin'`.
3. Active `auditee` updating their own `/users/{uid}` with `role: 'admin'` (privilege escalation).
4. Active `auditee` listing `/users` or `/authorized_users` (PII scraping).
5. Active `auditor` updating `/audit_submissions/workflow` `notes` or `status` (read-only violation).
6. Active `auditor` creating an `/audit_logs/{id}` record (read-only violation).
7. Active `auditee` creating `/audit_submissions/arbitrary_slug` outside the 5 allowed categories.
8. Active `auditee` updating `/audit_submissions/workflow` with `updatedBy` spoofed to another user's email.
9. Active `auditee` sending >50 items or an invalid object inside `links` or `fileReferences`.
10. Active `auditee` setting `status: 'submitted'` while leaving `submittedAt: null` (or setting `submittedAt` while `draft`).
11. Active `auditee` updating `/audit_submissions/workflow` after it reached `status: 'submitted'`.
12. Any user updating or deleting an existing `/audit_logs/{logId}` document.
