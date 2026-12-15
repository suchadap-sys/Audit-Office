import {
  AlertCircle,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { STATIC_DESIGN_PORTAL_DATE_ISO } from '../../data/sampleTopics';
import { formatThaiDateBE } from '../../utils/thaiDate';

export function AuthScreen() {
  const {
    gateState,
    firebaseUser,
    statusMessage,
    signInWithGoogle,
    signOut,
    retryAccessCheck,
  } = useAuth();

  const isLoading =
    gateState === 'loading-session' ||
    gateState === 'signing-in' ||
    gateState === 'checking-access' ||
    gateState === 'signing-out';

  const getHeading = () => {
    switch (gateState) {
      case 'loading-session':
        return 'กำลังตรวจสอบสถานะการเข้าสู่ระบบ...';
      case 'signing-in':
        return 'กำลังเข้าสู่ระบบด้วย Google...';
      case 'checking-access':
        return 'กำลังตรวจสอบสิทธิ์...';
      case 'signing-out':
        return 'กำลังออกจากระบบ...';
      case 'denied':
        return 'ไม่มีสิทธิ์เข้าใช้งาน';
      case 'role-error':
        return 'ไม่พบข้อมูลบทบาทผู้ใช้';
      case 'auth-error':
        return 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ';
      case 'signed-out':
      default:
        return 'เข้าสู่ระบบพอร์ทัลเอกสารตรวจสอบภายใน';
    }
  };

  const getDescription = () => {
    switch (gateState) {
      case 'loading-session':
        return 'ระบบกำลังตรวจสอบเซสชันผู้ใช้งานปัจจุบัน กรุณารอสักครู่';
      case 'signing-in':
        return 'กรุณาเลือกบัญชี Google ที่ได้รับอนุญาตในหน้าต่างที่เปิดขึ้น';
      case 'checking-access':
        return 'ระบบกำลังตรวจสอบรายชื่อผู้ได้รับอนุญาตและบทบาทการใช้งานจากฐานข้อมูล';
      case 'signing-out':
        return 'กำลังล้างข้อมูลเซสชันและกลับสู่หน้าลงชื่อเข้าใช้';
      case 'denied':
      case 'role-error':
      case 'auth-error':
        return (
          statusMessage ||
          'ไม่สามารถดำเนินการเข้าสู่ระบบได้ในขณะนี้ กรุณาติดต่อผู้ดูแลระบบ'
        );
      case 'signed-out':
      default:
        return 'พอร์ทัลนี้จำกัดการเข้าใช้งานเฉพาะบุคลากรที่ได้รับอนุญาตเท่านั้น กรุณาลงชื่อเข้าใช้ด้วยบัญชี Google ของท่านเพื่อตรวจสอบสิทธิ์และบทบาทการใช้งาน';
    }
  };

  const renderIcon = () => {
    if (isLoading) {
      return (
        <Loader2
          className="h-6 w-6 animate-spin text-olive-700"
          aria-hidden="true"
        />
      );
    }
    if (gateState === 'denied' || gateState === 'role-error') {
      return (
        <ShieldAlert
          className="h-6 w-6 text-umber-600"
          aria-hidden="true"
        />
      );
    }
    if (gateState === 'auth-error') {
      return (
        <AlertCircle
          className="h-6 w-6 text-umber-600"
          aria-hidden="true"
        />
      );
    }
    return (
      <ShieldCheck
        className="h-6 w-6 text-olive-700"
        aria-hidden="true"
      />
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-cream-50 text-ink-900">
      <header className="border-b border-beige-300 bg-[#FCFBF8]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <span className="font-serif text-base font-semibold tracking-tight text-ink-900 sm:text-lg">
            BU Audit Document Portal
          </span>
          <span className="text-xs text-ink-500 tabular-nums">
            {formatThaiDateBE(STATIC_DESIGN_PORTAL_DATE_ISO, 'full')}
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <section
          aria-live="polite"
          className="rounded-lg border border-beige-300 bg-[#FCFBF8] p-6 sm:p-8 md:p-10"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-beige-300 bg-cream-100">
              {renderIcon()}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-umber-600">
                ระบบยืนยันตัวตนและกำหนดสิทธิ์ · Module 2
              </p>
              <h1 className="font-serif text-2xl font-semibold leading-snug text-ink-900">
                {getHeading()}
              </h1>
              <p className="text-sm leading-relaxed text-ink-700">
                {getDescription()}
              </p>
            </div>
          </div>

          {firebaseUser?.email &&
          (gateState === 'denied' ||
            gateState === 'role-error' ||
            gateState === 'checking-access') ? (
            <div className="mt-6 border-t border-beige-200 pt-4 text-xs text-ink-500">
              <span>บัญชีที่ลงชื่อเข้าใช้: </span>
              <span className="font-medium text-ink-900">
                {firebaseUser.email}
              </span>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-beige-200 pt-6">
            {gateState === 'signed-out' || gateState === 'auth-error' ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-olive-700 bg-olive-700 px-5 py-2.5 text-sm font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800 whitespace-nowrap"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>เข้าสู่ระบบด้วย Google</span>
              </button>
            ) : null}

            {gateState === 'signing-in' ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-2 rounded-md border border-beige-300 bg-cream-100 px-5 py-2.5 text-sm font-medium text-ink-500 whitespace-nowrap"
              >
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>กำลังเข้าสู่ระบบ...</span>
              </button>
            ) : null}

            {(gateState === 'denied' || gateState === 'role-error') && (
              <>
                <button
                  type="button"
                  onClick={() => void retryAccessCheck()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-beige-300 bg-cream-50 px-4 py-2.5 text-sm font-medium text-ink-900 transition-colors duration-150 hover:border-olive-700 hover:text-olive-800 whitespace-nowrap"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>ตรวจสอบสิทธิ์อีกครั้ง</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-olive-700 bg-olive-700 px-4 py-2.5 text-sm font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800 whitespace-nowrap"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>ออกจากระบบ</span>
                </button>
              </>
            )}

            {gateState === 'auth-error' && firebaseUser ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-beige-300 bg-cream-50 px-4 py-2.5 text-sm font-medium text-ink-900 transition-colors duration-150 hover:border-olive-700 whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            ) : null}
          </div>
        </section>

        <section
          aria-label="ขอบเขตสิทธิ์ผู้ใช้งาน"
          className="mt-6 grid grid-cols-1 gap-3 text-xs text-ink-500 sm:grid-cols-3"
        >
          <div className="rounded-md border border-beige-200 bg-[#FCFBF8] p-3.5">
            <p className="font-semibold text-ink-900">Admin</p>
            <p className="mt-1 leading-relaxed">
              จัดการรายชื่อผู้มีสิทธิ์และกำหนดบทบาทในพอร์ทัล
            </p>
          </div>
          <div className="rounded-md border border-beige-200 bg-[#FCFBF8] p-3.5">
            <p className="font-semibold text-ink-900">Auditor</p>
            <p className="mt-1 leading-relaxed">
              เรียกดูและตรวจสอบข้อมูลเอกสารแบบอ่านอย่างเดียว
            </p>
          </div>
          <div className="rounded-md border border-beige-200 bg-[#FCFBF8] p-3.5">
            <p className="font-semibold text-ink-900">Auditee</p>
            <p className="mt-1 leading-relaxed">
              เข้าถึงพื้นที่กรอกข้อมูลและส่งเอกสารตามหัวข้อที่ได้รับมอบหมาย
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-beige-300 bg-cream-100/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>BU Audit Document Portal · การเข้าถึงข้อมูลอยู่ภายใต้กฎความปลอดภัย Firestore</p>
          <p>เฉพาะบัญชีที่ได้รับอนุญาตเท่านั้น</p>
        </div>
      </footer>
    </div>
  );
}
