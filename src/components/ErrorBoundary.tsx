import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  readonly children: React.ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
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
                  BU Audit Document Portal · สำนักทะเบียน มหาวิทยาลัยกรุงเทพ
                </p>
                <h1 className="font-serif text-xl font-semibold text-ink-900">
                  เกิดข้อผิดพลาดในการแสดงผล กรุณารีเฟรชหน้าเว็บ
                </h1>
                <p className="text-sm leading-relaxed text-ink-700">
                  ระบบไม่สามารถแสดงผลหน้าจอนี้ได้ตามปกติ กรุณากดปุ่มด้านล่างเพื่อโหลดหน้าเว็บใหม่อีกครั้ง
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-beige-200 pt-4">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-olive-700 bg-olive-700 px-4 py-2 text-xs font-medium text-cream-50 transition-colors duration-150 hover:bg-olive-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>โหลดหน้าเว็บใหม่</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
