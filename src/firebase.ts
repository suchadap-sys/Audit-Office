import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseAppletConfig from '../firebase-applet-config.json';

function readConfigValue(
  envValue: string | undefined,
  fallbackValue: string | undefined,
): string {
  const trimmedEnv = envValue?.trim();
  if (trimmedEnv) return trimmedEnv;
  const trimmedFallback = fallbackValue?.trim();
  return trimmedFallback ?? '';
}

function isPlaceholderValue(value: string): boolean {
  return (
    !value ||
    value.startsWith('YOUR_') ||
    value.startsWith('MY_') ||
    value === 'remixed-project-id'
  );
}

const env = import.meta.env;

const firebaseConfig = {
  apiKey: readConfigValue(env.VITE_FIREBASE_API_KEY, firebaseAppletConfig.apiKey),
  authDomain: readConfigValue(
    env.VITE_FIREBASE_AUTH_DOMAIN,
    firebaseAppletConfig.authDomain,
  ),
  projectId: readConfigValue(
    env.VITE_FIREBASE_PROJECT_ID,
    firebaseAppletConfig.projectId,
  ),
  storageBucket: readConfigValue(
    env.VITE_FIREBASE_STORAGE_BUCKET,
    firebaseAppletConfig.storageBucket,
  ),
  messagingSenderId: readConfigValue(
    env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppletConfig.messagingSenderId,
  ),
  appId: readConfigValue(env.VITE_FIREBASE_APP_ID, firebaseAppletConfig.appId),
};

const firestoreDatabaseId = readConfigValue(
  env.VITE_FIREBASE_DATABASE_ID,
  firebaseAppletConfig.firestoreDatabaseId,
);

const missingKeys: string[] = [];
if (isPlaceholderValue(firebaseConfig.apiKey)) {
  missingKeys.push('VITE_FIREBASE_API_KEY');
}
if (isPlaceholderValue(firebaseConfig.authDomain)) {
  missingKeys.push('VITE_FIREBASE_AUTH_DOMAIN');
}
if (isPlaceholderValue(firebaseConfig.projectId)) {
  missingKeys.push('VITE_FIREBASE_PROJECT_ID');
}
if (isPlaceholderValue(firebaseConfig.appId)) {
  missingKeys.push('VITE_FIREBASE_APP_ID');
}

export const firebaseConfigError: string | null =
  missingKeys.length > 0
    ? `ยังไม่ได้ตั้งค่า Environment Variables ของ Firebase ให้ครบถ้วน (${missingKeys.join(', ')}) กรุณาตรวจสอบการตั้งค่าใน Netlify หรือไฟล์ .env`
    : null;

const app: FirebaseApp | null = firebaseConfigError
  ? null
  : initializeApp(firebaseConfig);

export const db: Firestore = app
  ? firestoreDatabaseId && firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firestoreDatabaseId)
    : getFirestore(app)
  : (null as unknown as Firestore);

export const auth: Auth = app ? getAuth(app) : (null as unknown as Auth);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!app) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
