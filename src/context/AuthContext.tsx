import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { AlertTriangle } from 'lucide-react';
import { auth, firebaseConfigError, googleProvider } from '../firebase';
import {
  AuthorizedUserProfile,
  mapEnumToRoleString,
  resolveAuthorizedUser,
} from '../services/authService';
import { syncUserProfileToUsersCollection } from '../services/firestoreService';
import { UserProfileRecord } from '../types/audit';

export type AuthGateState =
  | 'loading-session'
  | 'signed-out'
  | 'signing-in'
  | 'checking-access'
  | 'authorized'
  | 'denied'
  | 'role-error'
  | 'auth-error'
  | 'signing-out';

interface AuthContextValue {
  readonly gateState: AuthGateState;
  readonly firebaseUser: User | null;
  readonly authorizedProfile: AuthorizedUserProfile | null;
  readonly syncedUserProfile: UserProfileRecord | null;
  readonly statusMessage: string | null;
  readonly signInWithGoogle: () => Promise<void>;
  readonly signOut: () => Promise<void>;
  readonly retryAccessCheck: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthErrorToThai(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'การเข้าสู่ระบบถูกยกเลิกเนื่องจากหน้าต่างถูกปิดก่อนดำเนินการเสร็จสิ้น';
    case 'auth/cancelled-popup-request':
      return 'มีการเปิดหน้าต่างเข้าสู่ระบบซ้อนกัน กรุณาลองใหม่อีกครั้ง';
    case 'auth/popup-blocked':
      return 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้แล้วลองใหม่';
    case 'auth/network-request-failed':
      return 'ไม่สามารถเชื่อมต่อเครือข่ายเพื่อตรวจสอบบัญชีได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่';
    case 'auth/unauthorized-domain':
      return 'โดเมนของเว็บไซต์นี้ยังไม่ได้รับอนุญาตในการตั้งค่า Firebase Authentication';
    default:
      return 'ไม่สามารถเข้าสู่ระบบด้วยบัญชี Google ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง';
  }
}

export function AuthProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const [gateState, setGateState] = useState<AuthGateState>('loading-session');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authorizedProfile, setAuthorizedProfile] =
    useState<AuthorizedUserProfile | null>(null);
  const [syncedUserProfile, setSyncedUserProfile] =
    useState<UserProfileRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const verifyUserAccess = useCallback(async (user: User) => {
    setGateState('checking-access');
    setStatusMessage(null);
    setAuthorizedProfile(null);
    setSyncedUserProfile(null);

    try {
      const result = await resolveAuthorizedUser(user);
      if (result.status === 'authorized') {
        try {
          const synced = await syncUserProfileToUsersCollection(
            user,
            mapEnumToRoleString(result.profile.role),
            result.profile.active,
          );
          setSyncedUserProfile(synced);
        } catch (syncError) {
          console.warn('User profile sync skipped:', syncError);
        }
        setAuthorizedProfile(result.profile);
        setGateState('authorized');
        return;
      }

      if (result.status === 'role-error') {
        setGateState('role-error');
        setStatusMessage(result.reason);
        return;
      }

      setGateState('denied');
      setStatusMessage(result.reason);
    } catch {
      setGateState('role-error');
      setStatusMessage(
        'ไม่สามารถตรวจสอบสิทธิ์และบทบาทผู้ใช้งานจากฐานข้อมูลได้ในขณะนี้',
      );
    }
  }, []);

  useEffect(() => {
    if (firebaseConfigError) {
      setGateState('auth-error');
      setStatusMessage(firebaseConfigError);
      return;
    }

    let active = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        if (!active) return;

        setFirebaseUser(user);

        if (!user) {
          setAuthorizedProfile(null);
          setSyncedUserProfile(null);
          setStatusMessage(null);
          setGateState('signed-out');
          return;
        }

        void verifyUserAccess(user);
      },
      (error) => {
        if (!active) return;
        setFirebaseUser(null);
        setAuthorizedProfile(null);
        setSyncedUserProfile(null);
        setGateState('auth-error');
        setStatusMessage(mapAuthErrorToThai(error));
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [verifyUserAccess]);

  const signInWithGoogle = useCallback(async () => {
    setGateState('signing-in');
    setStatusMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthorizedProfile(null);
      setSyncedUserProfile(null);
      setGateState('auth-error');
      setStatusMessage(mapAuthErrorToThai(error));
    }
  }, []);

  const signOut = useCallback(async () => {
    setGateState('signing-out');
    setStatusMessage(null);
    try {
      await firebaseSignOut(auth);
      setFirebaseUser(null);
      setAuthorizedProfile(null);
      setSyncedUserProfile(null);
      setGateState('signed-out');
    } catch {
      setGateState('auth-error');
      setStatusMessage('เกิดข้อผิดพลาดระหว่างออกจากระบบ กรุณาลองใหม่อีกครั้ง');
    }
  }, []);

  const retryAccessCheck = useCallback(async () => {
    if (!auth.currentUser) {
      setGateState('signed-out');
      setStatusMessage(null);
      return;
    }
    await verifyUserAccess(auth.currentUser);
  }, [verifyUserAccess]);

  if (firebaseConfigError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-50 px-4 py-12 text-ink-900">
        <div className="w-full max-w-lg rounded-lg border border-beige-300 bg-[#FCFBF8] p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-umber-600"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wide text-umber-600">
                BU Audit Document Portal · การตั้งค่าระบบ
              </p>
              <h1 className="font-serif text-xl font-semibold text-ink-900">
                ไม่พบการตั้งค่า Firebase สำหรับสภาพแวดล้อมนี้
              </h1>
              <p className="text-sm leading-relaxed text-ink-700">
                {firebaseConfigError}
              </p>
            </div>
          </div>
          <div className="mt-6 border-t border-beige-200 pt-4">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[40px] items-center justify-center rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800"
            >
              โหลดหน้าเว็บใหม่
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        gateState,
        firebaseUser,
        authorizedProfile,
        syncedUserProfile,
        statusMessage,
        signInWithGoogle,
        signOut,
        retryAccessCheck,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
