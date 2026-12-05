import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดชั่วคราว',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-6 text-center text-[#142420]">
          <div className="max-w-md border border-[#DFD8C8] bg-white p-8">
            <h1 className="font-display text-2xl font-semibold">ขออภัย ระบบขัดข้องชั่วคราว</h1>
            <p className="mt-2 text-sm text-stone-600">
              ไม่สามารถโหลดข้อมูลบางส่วนได้ในขณะนี้ กรุณาลองรีเฟรชหน้าเว็บใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 bg-[#142420] px-5 py-2.5 text-xs font-medium text-[#F7E5C2] transition-colors hover:bg-[#1E3630]"
            >
              รีเฟรชหน้าเว็บ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
