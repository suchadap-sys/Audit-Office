import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { UserRole } from '../types/audit';

export const BOOTSTRAP_ADMIN_EMAIL = 'suchada.p@bu.ac.th';
export const EMAIL_REGEX = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export type FirestoreRoleString = 'admin' | 'auditor' | 'auditee';

export interface AuthorizedUserProfile {
  readonly email: string;
  readonly displayName: string;
  readonly role: UserRole;
  readonly active: boolean;
  readonly unitName?: string;
  readonly createdAt?: Timestamp | null;
  readonly updatedAt?: Timestamp | null;
}

export type RoleResolutionResult =
  | { readonly status: 'authorized'; readonly profile: AuthorizedUserProfile }
  | { readonly status: 'denied'; readonly reason: string }
  | { readonly status: 'role-error'; readonly reason: string };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function mapRoleStringToEnum(roleValue: unknown): UserRole | null {
  if (roleValue === 'admin') return UserRole.Admin;
  if (roleValue === 'auditor') return UserRole.Auditor;
  if (roleValue === 'auditee') return UserRole.Auditee;
  return null;
}

export function mapEnumToRoleString(role: UserRole): FirestoreRoleString {
  switch (role) {
    case UserRole.Admin:
      return 'admin';
    case UserRole.Auditor:
      return 'auditor';
    case UserRole.Auditee:
      return 'auditee';
  }
}

export async function resolveAuthorizedUser(
  firebaseUser: User,
): Promise<RoleResolutionResult> {
  if (!firebaseUser.email || !firebaseUser.emailVerified) {
    return {
      status: 'denied',
      reason: 'บัญชีนี้ไม่มีอีเมลที่ได้รับการยืนยันตัวตนจากผู้ให้บริการ',
    };
  }

  const emailKey = normalizeEmail(firebaseUser.email);
  if (!EMAIL_REGEX.test(emailKey) || emailKey.length > 128) {
    return {
      status: 'denied',
      reason: 'รูปแบบอีเมลไม่ถูกต้องตามข้อกำหนดของระบบ',
    };
  }

  const docPath = `authorized_users/${emailKey}`;
  const userRef = doc(db, 'authorized_users', emailKey);

  try {
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      if (emailKey === BOOTSTRAP_ADMIN_EMAIL) {
        const displayName = (
          firebaseUser.displayName?.trim() || 'ผู้ดูแลระบบเริ่มต้น'
        ).slice(0, 120);
        try {
          await setDoc(userRef, {
            email: emailKey,
            displayName,
            role: 'admin',
            active: true,
            unitName: 'ผู้ดูแลระบบ',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            updatedByUid: firebaseUser.uid,
          });
        } catch (writeError) {
          handleFirestoreError(writeError, OperationType.WRITE, docPath);
        }

        return {
          status: 'authorized',
          profile: {
            email: emailKey,
            displayName,
            role: UserRole.Admin,
            active: true,
            unitName: 'ผู้ดูแลระบบ',
          },
        };
      }

      return {
        status: 'denied',
        reason:
          'บัญชีอีเมลนี้ยังไม่ได้รับการเพิ่มเข้าสู่รายชื่อผู้มีสิทธิ์ใช้งานพอร์ทัล กรุณาติดต่อผู้ดูแลระบบ',
      };
    }

    const data = snap.data();
    if (data.active !== true) {
      return {
        status: 'denied',
        reason:
          'บัญชีผู้ใช้งานนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ',
      };
    }

    const resolvedRole = mapRoleStringToEnum(data.role);
    if (!resolvedRole) {
      return {
        status: 'role-error',
        reason:
          'ข้อมูลบทบาทผู้ใช้ไม่ถูกต้องหรือไม่ครบถ้วน ระบบจึงไม่สามารถกำหนดสิทธิ์เข้าใช้งานได้',
      };
    }

    return {
      status: 'authorized',
      profile: {
        email: typeof data.email === 'string' ? data.email : emailKey,
        displayName:
          typeof data.displayName === 'string' && data.displayName.trim()
            ? data.displayName
            : firebaseUser.displayName || emailKey,
        role: resolvedRole,
        active: true,
        unitName:
          typeof data.unitName === 'string' ? data.unitName : undefined,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt : null,
        updatedAt:
          data.updatedAt instanceof Timestamp ? data.updatedAt : null,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function listAuthorizedUsers(): Promise<AuthorizedUserProfile[]> {
  const path = 'authorized_users';
  try {
    const q = query(
      collection(db, path),
      orderBy('email', 'asc'),
      limit(100),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const role = mapRoleStringToEnum(data.role) ?? UserRole.Auditee;
      return {
        email: typeof data.email === 'string' ? data.email : docSnap.id,
        displayName:
          typeof data.displayName === 'string' ? data.displayName : docSnap.id,
        role,
        active: data.active === true,
        unitName:
          typeof data.unitName === 'string' ? data.unitName : undefined,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt : null,
        updatedAt:
          data.updatedAt instanceof Timestamp ? data.updatedAt : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface UpsertAuthorizedUserInput {
  readonly email: string;
  readonly displayName: string;
  readonly role: UserRole;
  readonly active: boolean;
  readonly unitName?: string;
}

export async function upsertAuthorizedUser(
  input: UpsertAuthorizedUserInput,
  isExisting: boolean,
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนดำเนินการ');
  }

  const emailKey = normalizeEmail(input.email);
  if (!EMAIL_REGEX.test(emailKey) || emailKey.length > 128) {
    throw new Error('รูปแบบอีเมลไม่ถูกต้อง (ต้องเป็นตัวพิมพ์เล็กและไม่เกิน 128 ตัวอักษร)');
  }

  const trimmedDisplayName = input.displayName.trim().slice(0, 120);
  if (trimmedDisplayName.length < 1) {
    throw new Error('กรุณาระบุชื่อที่แสดงของผู้ใช้งาน');
  }

  const trimmedUnitName = (input.unitName ?? '').trim().slice(0, 160);
  const roleStr = mapEnumToRoleString(input.role);
  const docPath = `authorized_users/${emailKey}`;
  const docRef = doc(db, 'authorized_users', emailKey);

  try {
    if (isExisting) {
      await updateDoc(docRef, {
        displayName: trimmedDisplayName,
        role: roleStr,
        active: input.active,
        unitName: trimmedUnitName,
        updatedAt: serverTimestamp(),
        updatedByUid: currentUser.uid,
      });
    } else {
      await setDoc(docRef, {
        email: emailKey,
        displayName: trimmedDisplayName,
        role: roleStr,
        active: input.active,
        unitName: trimmedUnitName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        updatedByUid: currentUser.uid,
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      docPath,
    );
  }
}

export async function removeAuthorizedUser(email: string): Promise<void> {
  const emailKey = normalizeEmail(email);
  if (emailKey === BOOTSTRAP_ADMIN_EMAIL) {
    throw new Error('ไม่สามารถลบผู้ดูแลระบบเริ่มต้นออกจากระบบได้');
  }

  const docPath = `authorized_users/${emailKey}`;
  try {
    await deleteDoc(doc(db, 'authorized_users', emailKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
