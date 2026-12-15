import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QuerySnapshot,
  DocumentData,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, FirestoreErrorInfo, OperationType } from '../firebase';
import {
  AuditCategoryId,
  AuditLogRecord,
  AuditSubmissionRecord,
  ExternalLinkItem,
  FileReferenceItem,
  FirestoreRoleCode,
  SubmissionStatusCode,
  UserProfileRecord,
} from '../types/audit';

export interface DefaultAuditCategory {
  readonly categoryId: AuditCategoryId;
  readonly orderLabel: string;
  readonly categoryTitleTh: string;
  readonly scopeNote: string;
  readonly timeframeNote?: string;
}

export const DEFAULT_AUDIT_CATEGORIES: readonly DefaultAuditCategory[] = [
  {
    categoryId: AuditCategoryId.Workflow,
    orderLabel: '01',
    categoryTitleTh: 'Workflow / คู่มือ',
    scopeNote: 'ขั้นตอนการปฏิบัติงานและคู่มือมาตรฐานประจำหน่วยงาน',
  },
  {
    categoryId: AuditCategoryId.Applications,
    orderLabel: '02',
    categoryTitleTh: 'โปรแกรมประยุกต์',
    scopeNote: 'ระบบสารสนเทศและโปรแกรมประยุกต์ที่ใช้งานภายในหน่วยงาน',
  },
  {
    categoryId: AuditCategoryId.Regulations,
    orderLabel: '03',
    categoryTitleTh: 'ระเบียบข้อบังคับ',
    scopeNote: 'ประกาศ ข้อบังคับ และแนวปฏิบัติที่เกี่ยวข้องกับการดำเนินงาน',
  },
  {
    categoryId: AuditCategoryId.StrategicPlan,
    orderLabel: '04',
    categoryTitleTh: 'แผนกลยุทธ์ / แผนปฏิบัติงาน',
    scopeNote: 'แผนกลยุทธ์ แผนปฏิบัติการประจำปี และตัวชี้วัดที่เกี่ยวข้อง',
  },
  {
    categoryId: AuditCategoryId.MeetingMinutes,
    orderLabel: '05',
    categoryTitleTh: 'รายงานการประชุม (พ.ศ. 2563 - ปัจจุบัน)',
    scopeNote: 'เอกสารรายงานการประชุมที่เกี่ยวข้องกับการกำกับและติดตามงาน',
    timeframeNote: 'ตั้งแต่ พ.ศ. 2563 – ปัจจุบัน',
  },
];

const CATEGORY_ORDER_MAP: Record<AuditCategoryId, number> = {
  [AuditCategoryId.Workflow]: 0,
  [AuditCategoryId.Applications]: 1,
  [AuditCategoryId.Regulations]: 2,
  [AuditCategoryId.StrategicPlan]: 3,
  [AuditCategoryId.MeetingMinutes]: 4,
};

export function logAndTranslateFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): Error {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: rawMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));

  const lower = rawMessage.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return new Error('ไม่มีสิทธิ์เข้าถึงหรือแก้ไขข้อมูลตามกฎความปลอดภัยของระบบ');
  }
  if (lower.includes('the client is offline') || lower.includes('unavailable')) {
    return new Error('ไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้ กรุณาตรวจสอบอินเทอร์เน็ต');
  }
  if (lower.includes('quota exceeded')) {
    return new Error('เกินโควตาการใช้งานฐานข้อมูลประจำวัน กรุณาลองใหม่ในวันถัดไป');
  }
  return new Error('เกิดข้อผิดพลาดในการติดต่อฐานข้อมูล Firestore');
}

export async function syncUserProfileToUsersCollection(
  firebaseUser: User,
  verifiedRole: FirestoreRoleCode,
  isActive: boolean,
): Promise<UserProfileRecord> {
  const uid = firebaseUser.uid;
  const email = (firebaseUser.email ?? '').trim().toLowerCase();
  const displayName = (firebaseUser.displayName?.trim() || email).slice(0, 120);
  const docPath = `users/${uid}`;
  const userDocRef = doc(db, 'users', uid);

  try {
    const existingSnap = await getDoc(userDocRef);

    if (!existingSnap.exists()) {
      await setDoc(userDocRef, {
        uid,
        email,
        displayName,
        role: verifiedRole,
        isActive,
        lastLoginAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userDocRef, {
        displayName,
        role: verifiedRole,
        isActive,
        lastLoginAt: serverTimestamp(),
      });
    }

    const updatedSnap = await getDoc(userDocRef);
    const data = updatedSnap.data();
    return {
      uid,
      email,
      displayName,
      role: verifiedRole,
      isActive,
      lastLoginAt:
        data?.lastLoginAt instanceof Timestamp ? data.lastLoginAt : null,
      createdAt: data?.createdAt instanceof Timestamp ? data.createdAt : null,
    };
  } catch (error) {
    throw logAndTranslateFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function listSyncedUsers(): Promise<UserProfileRecord[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('email', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const role =
        data.role === 'admin' || data.role === 'auditor' || data.role === 'auditee'
          ? data.role
          : 'auditee';
      return {
        uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
        email: typeof data.email === 'string' ? data.email : '',
        displayName:
          typeof data.displayName === 'string' ? data.displayName : '',
        role,
        isActive: data.isActive === true,
        lastLoginAt:
          data.lastLoginAt instanceof Timestamp ? data.lastLoginAt : null,
        createdAt:
          data.createdAt instanceof Timestamp ? data.createdAt : null,
      };
    });
  } catch (error) {
    throw logAndTranslateFirestoreError(error, OperationType.LIST, path);
  }
}

function parseExternalLinks(raw: unknown): ExternalLinkItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .slice(0, 50)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `link-${idx + 1}`,
      title: typeof item.title === 'string' ? item.title : '',
      url: typeof item.url === 'string' ? item.url : '',
      yearBE: typeof item.yearBE === 'number' ? item.yearBE : 2569,
    }));
}

function parseFileReferences(raw: unknown): FileReferenceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .slice(0, 50)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `file-${idx + 1}`,
      fileName: typeof item.fileName === 'string' ? item.fileName : '',
      fileUrl: typeof item.fileUrl === 'string' ? item.fileUrl : '',
      notes: typeof item.notes === 'string' ? item.notes : '',
    }));
}

function parseStatusCode(raw: unknown): SubmissionStatusCode {
  if (
    raw === SubmissionStatusCode.NotStarted ||
    raw === SubmissionStatusCode.InProgress ||
    raw === SubmissionStatusCode.Draft ||
    raw === SubmissionStatusCode.Submitted
  ) {
    return raw;
  }
  return SubmissionStatusCode.NotStarted;
}

function mapSubmissionsSnapshot(
  snap: QuerySnapshot<DocumentData>,
): AuditSubmissionRecord[] {
  const records: AuditSubmissionRecord[] = snap.docs.map((docSnap) => {
    const data = docSnap.data();
    const categoryId = data.categoryId as AuditCategoryId;
    return {
      categoryId,
      categoryTitleTh:
        typeof data.categoryTitleTh === 'string' ? data.categoryTitleTh : '',
      status: parseStatusCode(data.status),
      description: typeof data.description === 'string' ? data.description : '',
      links: parseExternalLinks(data.links),
      fileReferences: parseFileReferences(data.fileReferences),
      notes: typeof data.notes === 'string' ? data.notes : '',
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
      updatedAt:
        data.updatedAt instanceof Timestamp ? data.updatedAt : null,
      submittedAt:
        data.submittedAt instanceof Timestamp ? data.submittedAt : null,
    };
  });

  return records.sort(
    (a, b) =>
      (CATEGORY_ORDER_MAP[a.categoryId] ?? 99) -
      (CATEGORY_ORDER_MAP[b.categoryId] ?? 99),
  );
}

export async function listAuditSubmissions(): Promise<AuditSubmissionRecord[]> {
  const path = 'audit_submissions';
  try {
    const q = query(
      collection(db, path),
      where('categoryId', 'in', [
        AuditCategoryId.Workflow,
        AuditCategoryId.Applications,
        AuditCategoryId.Regulations,
        AuditCategoryId.StrategicPlan,
        AuditCategoryId.MeetingMinutes,
      ]),
      limit(20),
    );
    const snap = await getDocs(q);
    return mapSubmissionsSnapshot(snap);
  } catch (error) {
    throw logAndTranslateFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAuditSubmissions(
  onData: (records: AuditSubmissionRecord[]) => void,
  onError: (error: Error) => void,
): () => void {
  const path = 'audit_submissions';
  const q = query(
    collection(db, path),
    where('categoryId', 'in', [
      AuditCategoryId.Workflow,
      AuditCategoryId.Applications,
      AuditCategoryId.Regulations,
      AuditCategoryId.StrategicPlan,
      AuditCategoryId.MeetingMinutes,
    ]),
    limit(20),
  );

  return onSnapshot(
    q,
    (snap) => {
      onData(mapSubmissionsSnapshot(snap));
    },
    (error) => {
      onError(logAndTranslateFirestoreError(error, OperationType.LIST, path));
    },
  );
}

export async function initializeDefaultSubmissionsIfNeeded(
  existingSubmissions: readonly AuditSubmissionRecord[],
  userEmail: string,
): Promise<{ readonly seededCount: number }> {
  const existingIds = new Set(existingSubmissions.map((s) => s.categoryId));
  const missing = DEFAULT_AUDIT_CATEGORIES.filter(
    (cat) => !existingIds.has(cat.categoryId),
  );

  if (missing.length === 0) {
    return { seededCount: 0 };
  }

  const normalizedEmail = userEmail.trim().toLowerCase();
  const batch = writeBatch(db);

  for (const cat of missing) {
    const docRef = doc(db, 'audit_submissions', cat.categoryId);
    batch.set(docRef, {
      categoryId: cat.categoryId,
      categoryTitleTh: cat.categoryTitleTh,
      status: SubmissionStatusCode.NotStarted,
      description: '',
      links: [],
      fileReferences: [],
      notes: '',
      updatedBy: normalizedEmail,
      updatedAt: serverTimestamp(),
      submittedAt: null,
    });
  }

  try {
    await batch.commit();
    await appendAuditLog({
      action: `สร้างหัวข้อเอกสารเริ่มต้น ${missing.length} รายการ`,
      categoryId: 'system',
      performedBy: normalizedEmail,
    });
    return { seededCount: missing.length };
  } catch (error) {
    throw logAndTranslateFirestoreError(
      error,
      OperationType.CREATE,
      'audit_submissions',
    );
  }
}

export interface UpdateAuditSubmissionInput {
  readonly categoryId: AuditCategoryId;
  readonly status: SubmissionStatusCode;
  readonly description: string;
  readonly links: readonly ExternalLinkItem[];
  readonly fileReferences: readonly FileReferenceItem[];
  readonly notes: string;
  readonly updatedBy: string;
}

export async function updateAuditSubmission(
  input: UpdateAuditSubmissionInput,
): Promise<void> {
  const normalizedEmail = input.updatedBy.trim().toLowerCase();
  const sanitizedLinks = input.links.slice(0, 50).map((link, idx) => ({
    id: (link.id || `link-${idx + 1}`).slice(0, 64),
    title: link.title.trim().slice(0, 200),
    url: link.url.trim().slice(0, 1000),
    yearBE: Math.min(2700, Math.max(2500, Math.round(link.yearBE || 2569))),
  }));

  const sanitizedFileRefs = input.fileReferences
    .slice(0, 50)
    .map((fileRef, idx) => ({
      id: (fileRef.id || `file-${idx + 1}`).slice(0, 64),
      fileName: fileRef.fileName.trim().slice(0, 240),
      fileUrl: fileRef.fileUrl.trim().slice(0, 1000),
      notes: fileRef.notes.trim().slice(0, 500),
    }));

  const docPath = `audit_submissions/${input.categoryId}`;
  const docRef = doc(db, 'audit_submissions', input.categoryId);

  try {
    await updateDoc(docRef, {
      status: input.status,
      description: input.description.trim().slice(0, 4000),
      links: sanitizedLinks,
      fileReferences: sanitizedFileRefs,
      notes: input.notes.trim().slice(0, 4000),
      updatedBy: normalizedEmail,
      updatedAt: serverTimestamp(),
      submittedAt:
        input.status === SubmissionStatusCode.Submitted
          ? serverTimestamp()
          : null,
    });

    await appendAuditLog({
      action: `อัปเดตสถานะเป็น "${input.status}"`,
      categoryId: input.categoryId,
      performedBy: normalizedEmail,
    });
  } catch (error) {
    throw logAndTranslateFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function appendAuditLog(entry: {
  readonly action: string;
  readonly categoryId: AuditCategoryId | 'system';
  readonly performedBy: string;
}): Promise<void> {
  const path = 'audit_logs';
  try {
    await addDoc(collection(db, path), {
      action: entry.action.trim().slice(0, 160),
      categoryId: entry.categoryId,
      performedBy: entry.performedBy.trim().toLowerCase(),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    // Audit log write failure should surface gracefully if needed without crashing caller
    console.warn(
      'Unable to append audit log:',
      logAndTranslateFirestoreError(error, OperationType.CREATE, path).message,
    );
  }
}

export async function listAuditLogs(params: {
  readonly role: 'admin' | 'auditor' | 'auditee';
  readonly userEmail: string;
}): Promise<AuditLogRecord[]> {
  const path = 'audit_logs';
  const normalizedEmail = params.userEmail.trim().toLowerCase();
  try {
    const q =
      params.role === 'auditee'
        ? query(
            collection(db, path),
            where('performedBy', '==', normalizedEmail),
            limit(20),
          )
        : query(
            collection(db, path),
            orderBy('timestamp', 'desc'),
            limit(20),
          );

    const snap = await getDocs(q);
    const logs = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        action: typeof data.action === 'string' ? data.action : '',
        categoryId:
          typeof data.categoryId === 'string' ? data.categoryId : 'system',
        performedBy:
          typeof data.performedBy === 'string' ? data.performedBy : '',
        timestamp:
          data.timestamp instanceof Timestamp ? data.timestamp : null,
      };
    });

    return logs.sort((a, b) => {
      const aMs = a.timestamp?.toMillis() ?? 0;
      const bMs = b.timestamp?.toMillis() ?? 0;
      return bMs - aMs;
    });
  } catch (error) {
    throw logAndTranslateFirestoreError(error, OperationType.LIST, path);
  }
}
