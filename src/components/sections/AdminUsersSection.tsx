import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import {
  AuthorizedUserProfile,
  BOOTSTRAP_ADMIN_EMAIL,
  EMAIL_REGEX,
  listAuthorizedUsers,
  mapEnumToRoleString,
  normalizeEmail,
  removeAuthorizedUser,
  upsertAuthorizedUser,
} from '../../services/authService';
import {
  listSyncedUsers,
  logAndTranslateFirestoreError,
} from '../../services/firestoreService';
import { OperationType } from '../../firebase';
import { UserProfileRecord, UserRole } from '../../types/audit';
import { formatTimestampBE } from '../../utils/thaiDate';
import { EmptyState } from '../ui/EmptyState';
import { PageHeader } from '../ui/PageHeader';

const ROLE_OPTIONS: readonly { readonly value: UserRole; readonly label: string }[] = [
  { value: UserRole.Auditee, label: 'Auditee (ผู้รับการตรวจสอบ)' },
  { value: UserRole.Auditor, label: 'Auditor (ผู้ตรวจสอบ · อ่านอย่างเดียว)' },
  { value: UserRole.Admin, label: 'Admin (ผู้ดูแลระบบ)' },
];

export function AdminUsersSection() {
  const [users, setUsers] = useState<AuthorizedUserProfile[]>([]);
  const [syncedUsers, setSyncedUsers] = useState<UserProfileRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [unitNameInput, setUnitNameInput] = useState('');
  const [roleInput, setRoleInput] = useState<UserRole>(UserRole.Auditee);
  const [activeInput, setActiveInput] = useState(true);
  const [editingEmail, setEditingEmail] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [allowlist, profiles] = await Promise.all([
        listAuthorizedUsers(),
        listSyncedUsers(),
      ]);
      setUsers(allowlist);
      setSyncedUsers(profiles);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถโหลดรายชื่อผู้ใช้งานที่ได้รับอนุญาตได้ในขณะนี้',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const syncRoleToUsersCollectionIfExists = async (
    email: string,
    role: UserRole,
    active: boolean,
    displayName: string,
  ) => {
    const match = syncedUsers.find((u) => u.email.toLowerCase() === email);
    if (!match) return;
    try {
      await updateDoc(doc(db, 'users', match.uid), {
        displayName: displayName.trim().slice(0, 120),
        role: mapEnumToRoleString(role),
        isActive: active,
        lastLoginAt: serverTimestamp(),
      });
    } catch (err) {
      throw logAndTranslateFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${match.uid}`,
      );
    }
  };

  const resetForm = () => {
    setEditingEmail(null);
    setEmailInput('');
    setDisplayNameInput('');
    setUnitNameInput('');
    setRoleInput(UserRole.Auditee);
    setActiveInput(true);
    setFormError(null);
  };

  const handleEditUser = (user: AuthorizedUserProfile) => {
    setEditingEmail(user.email);
    setEmailInput(user.email);
    setDisplayNameInput(user.displayName);
    setUnitNameInput(user.unitName ?? '');
    setRoleInput(user.role);
    setActiveInput(user.active);
    setFormError(null);
    setFormSuccess(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const normalized = normalizeEmail(emailInput);
    if (!EMAIL_REGEX.test(normalized) || normalized.length > 128) {
      setFormError('กรุณากรอกอีเมลที่ถูกต้อง (ความยาว 5–128 ตัวอักษร)');
      return;
    }

    if (displayNameInput.trim().length < 1) {
      setFormError('กรุณาระบุชื่อผู้ใช้งาน');
      return;
    }

    setSubmitting(true);
    try {
      const isExisting =
        editingEmail !== null ||
        users.some((u) => u.email === normalized);

      await upsertAuthorizedUser(
        {
          email: normalized,
          displayName: displayNameInput,
          role: roleInput,
          active: activeInput,
          unitName: unitNameInput,
        },
        isExisting,
      );

      await syncRoleToUsersCollectionIfExists(
        normalized,
        roleInput,
        activeInput,
        displayNameInput,
      );

      setFormSuccess(
        isExisting
          ? `อัปเดตสิทธิ์ของ ${normalized} เรียบร้อยแล้ว`
          : `เพิ่มสิทธิ์ผู้ใช้งาน ${normalized} เรียบร้อยแล้ว`,
      );
      resetForm();
      await fetchUsers();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: AuthorizedUserProfile) => {
    setFormError(null);
    setFormSuccess(null);
    try {
      await upsertAuthorizedUser(
        {
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          active: !user.active,
          unitName: user.unitName,
        },
        true,
      );
      await syncRoleToUsersCollectionIfExists(
        user.email,
        user.role,
        !user.active,
        user.displayName,
      );
      setFormSuccess(
        !user.active
          ? `เปิดใช้งานบัญชี ${user.email} แล้ว`
          : `ระงับการใช้งานบัญชี ${user.email} แล้ว`,
      );
      await fetchUsers();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถปรับสถานะการใช้งานบัญชีนี้ได้',
      );
    }
  };

  const handleDeleteUser = async (user: AuthorizedUserProfile) => {
    if (user.email === BOOTSTRAP_ADMIN_EMAIL) return;
    setFormError(null);
    setFormSuccess(null);
    try {
      await removeAuthorizedUser(user.email);
      if (editingEmail === user.email) {
        resetForm();
      }
      setFormSuccess(`ลบสิทธิ์ของ ${user.email} ออกจากระบบแล้ว`);
      await fetchUsers();
    } catch {
      setFormError('ไม่สามารถลบผู้ใช้งานออกจากรายการได้');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="การจัดการสิทธิ์ผู้ใช้งาน · Admin Only"
        title="รายชื่อผู้ได้รับอนุญาตและบทบาทในพอร์ทัล"
        description="เพิ่ม แก้ไข หรือระงับสิทธิ์บัญชี Google ที่ได้รับอนุญาตให้เข้าใช้งานพอร์ทัล การเปลี่ยนแปลงสิทธิ์ทั้งหมดถูกบังคับใช้โดย Firestore Security Rules และซิงค์ไปยังคอลเลกชัน users"
        actionSlot={
          <button
            type="button"
            onClick={() => void fetchUsers()}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-beige-300 bg-[#FCFBF8] px-3.5 py-2 text-xs font-medium text-ink-900 transition-colors duration-150 hover:border-olive-700 hover:text-olive-800 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>รีเฟรชรายชื่อ</span>
          </button>
        }
      />

      {/* Add / Edit Authorized User Form */}
      <section
        aria-labelledby="user-form-heading"
        className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 md:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-beige-200 pb-3">
          <h2
            id="user-form-heading"
            className="font-serif text-lg font-semibold text-ink-900"
          >
            {editingEmail
              ? `แก้ไขข้อมูลสิทธิ์: ${editingEmail}`
              : 'เพิ่มผู้ใช้งานที่ได้รับอนุญาต'}
          </h2>
          {editingEmail ? (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-umber-600 underline-offset-4 hover:underline"
            >
              ยกเลิกการแก้ไข
            </button>
          ) : null}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="user-email"
                className="mb-1.5 block text-xs font-medium text-ink-700"
              >
                อีเมลบัญชี Google <span className="text-umber-600">*</span>
              </label>
              <input
                id="user-email"
                type="email"
                required
                maxLength={128}
                disabled={editingEmail !== null}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="name@bu.ac.th"
                className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 disabled:cursor-not-allowed disabled:bg-cream-100 disabled:text-ink-500"
              />
            </div>

            <div>
              <label
                htmlFor="user-display-name"
                className="mb-1.5 block text-xs font-medium text-ink-700"
              >
                ชื่อที่แสดงในระบบ <span className="text-umber-600">*</span>
              </label>
              <input
                id="user-display-name"
                type="text"
                required
                maxLength={120}
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="เช่น สุชาดา พ."
                className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500"
              />
            </div>

            <div>
              <label
                htmlFor="user-role"
                className="mb-1.5 block text-xs font-medium text-ink-700"
              >
                บทบาทผู้ใช้งาน <span className="text-umber-600">*</span>
              </label>
              <select
                id="user-role"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value as UserRole)}
                className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="user-unit"
                className="mb-1.5 block text-xs font-medium text-ink-700"
              >
                หน่วยงาน / ฝ่าย (ไม่บังคับ)
              </label>
              <input
                id="user-unit"
                type="text"
                maxLength={160}
                value={unitNameInput}
                onChange={(e) => setUnitNameInput(e.target.value)}
                placeholder="เช่น สำนักทะเบียน"
                className="min-h-[40px] w-full rounded-md border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                checked={activeInput}
                onChange={(e) => setActiveInput(e.target.checked)}
                className="h-4 w-4 rounded border-beige-300 accent-olive-700"
              />
              <span>เปิดใช้งานสิทธิ์การเข้าถึงบัญชีนี้</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {editingEmail ? 'บันทึกการแก้ไขสิทธิ์' : 'เพิ่มผู้ใช้งานที่ได้รับอนุญาต'}
              </span>
            </button>
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-medium text-[#8C2D19]">
              {formError}
            </p>
          ) : null}

          {formSuccess ? (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-olive-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{formSuccess}</span>
            </p>
          ) : null}
        </form>
      </section>

      {/* Authorized Users List */}
      <section aria-labelledby="user-list-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="user-list-heading"
            className="font-serif text-lg font-semibold text-ink-900"
          >
            บัญชีผู้ใช้งานในระบบ (authorized_users)
          </h2>
          <span className="text-xs text-ink-500 tabular-nums">
            ทั้งหมด {users.length} รายการ
          </span>
        </div>

        {loadError ? (
          <div
            role="alert"
            className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-5 text-sm text-[#8C2D19]"
          >
            {loadError}
          </div>
        ) : loading ? (
          <div className="flex items-center gap-2 rounded-lg border border-beige-300 bg-[#FCFBF8] p-6 text-sm text-ink-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>กำลังโหลดรายชื่อผู้ใช้งาน...</span>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            title="ยังไม่มีรายชื่อผู้ใช้งานที่บันทึกไว้"
            description="คุณสามารถเพิ่มอีเมลของผู้ตรวจสอบ (Auditor), ผู้รับการตรวจสอบ (Auditee) หรือผู้ดูแลระบบ (Admin) จากแบบฟอร์มด้านบน"
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
            <div className="hidden md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-beige-300 bg-cream-100/70 text-xs font-medium text-ink-500">
                    <th scope="col" className="py-3 pl-4 pr-3">
                      ผู้ใช้งาน
                    </th>
                    <th scope="col" className="px-3 py-3">
                      บทบาท
                    </th>
                    <th scope="col" className="px-3 py-3">
                      สถานะสิทธิ์
                    </th>
                    <th scope="col" className="px-3 py-3">
                      อัปเดตล่าสุด (พ.ศ.)
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-4 text-right">
                      จัดการ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const isBootstrap = user.email === BOOTSTRAP_ADMIN_EMAIL;
                    return (
                      <tr
                        key={user.email}
                        className="border-b border-beige-200 last:border-b-0"
                      >
                        <td className="py-3.5 pl-4 pr-3 align-top">
                          <p className="text-sm font-medium text-ink-900">
                            {user.displayName}
                          </p>
                          <p className="text-xs text-ink-500">
                            {user.email}
                            {user.unitName ? ` · ${user.unitName}` : ''}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 align-top font-mono text-xs text-ink-900">
                          {user.role}
                        </td>
                        <td className="px-3 py-3.5 align-top">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              user.active ? 'text-olive-800' : 'text-ink-500'
                            }`}
                          >
                            {user.active ? (
                              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{user.active ? 'เปิดใช้งาน' : 'ระงับสิทธิ์'}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3.5 align-top text-xs text-ink-700 tabular-nums whitespace-nowrap">
                          {formatTimestampBE(user.updatedAt)}
                        </td>
                        <td className="py-3.5 pl-3 pr-4 text-right align-top">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEditUser(user)}
                              className="min-h-[34px] rounded-md border border-beige-300 bg-cream-50 px-2.5 py-1 text-xs font-medium text-ink-900 hover:border-olive-700 whitespace-nowrap"
                            >
                              แก้ไข
                            </button>
                            {!isBootstrap ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleActive(user)}
                                  className="min-h-[34px] rounded-md border border-beige-300 bg-cream-50 px-2.5 py-1 text-xs font-medium text-ink-700 hover:border-umber-500 whitespace-nowrap"
                                >
                                  {user.active ? 'ระงับ' : 'เปิดใช้'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteUser(user)}
                                  aria-label={`ลบสิทธิ์ของ ${user.email}`}
                                  className="inline-flex min-h-[34px] items-center justify-center rounded-md border border-beige-300 bg-cream-50 px-2 py-1 text-xs text-umber-600 hover:border-[#8C2D19] hover:text-[#8C2D19]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-ink-500 whitespace-nowrap">
                                ผู้ดูแลเริ่มต้น
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-beige-200 md:hidden">
              {users.map((user) => {
                const isBootstrap = user.email === BOOTSTRAP_ADMIN_EMAIL;
                return (
                  <div key={user.email} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-ink-900">
                          {user.displayName}
                        </p>
                        <p className="text-xs text-ink-500">{user.email}</p>
                        {user.unitName ? (
                          <p className="text-xs text-ink-500">{user.unitName}</p>
                        ) : null}
                      </div>
                      <span className="font-mono text-xs font-medium text-umber-600">
                        {user.role}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          user.active ? 'text-olive-800' : 'text-ink-500'
                        }`}
                      >
                        {user.active ? (
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{user.active ? 'เปิดใช้งาน' : 'ระงับสิทธิ์'}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditUser(user)}
                          className="min-h-[36px] rounded-md border border-beige-300 bg-cream-50 px-3 py-1 text-xs font-medium text-ink-900"
                        >
                          แก้ไข
                        </button>
                        {!isBootstrap ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(user)}
                            className="min-h-[36px] rounded-md border border-beige-300 bg-cream-50 px-3 py-1 text-xs font-medium text-ink-700"
                          >
                            {user.active ? 'ระงับ' : 'เปิดใช้'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Synced UID Profiles (users collection) */}
      <section aria-labelledby="synced-users-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="synced-users-heading"
            className="font-serif text-lg font-semibold text-ink-900"
          >
            ประวัติการเข้าสู่ระบบที่ซิงค์ล่าสุด (users)
          </h2>
          <span className="text-xs text-ink-500 tabular-nums">
            {syncedUsers.length} บัญชีที่เคยเข้าสู่ระบบ
          </span>
        </div>

        {syncedUsers.length === 0 ? (
          <p className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-4 text-xs text-ink-500">
            ยังไม่มีประวัติการเข้าสู่ระบบในคอลเลกชัน users (ข้อมูลจะถูกสร้างอัตโนมัติเมื่อผู้ใช้งานลงชื่อเข้าใช้ครั้งแรก)
          </p>
        ) : (
          <div className="divide-y divide-beige-200 overflow-hidden rounded-lg border border-beige-300 bg-[#FCFBF8]">
            {syncedUsers.map((profile) => (
              <div
                key={profile.uid}
                className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <span className="font-medium text-ink-900">
                    {profile.displayName}
                  </span>
                  <span className="text-ink-500"> · {profile.email}</span>
                </div>
                <div className="flex items-center gap-3 text-ink-500 tabular-nums">
                  <span className="font-mono text-umber-600">{profile.role}</span>
                  <span>
                    เข้าใช้ล่าสุด:{' '}
                    {formatTimestampBE(profile.lastLoginAt, {
                      includeTime: true,
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
