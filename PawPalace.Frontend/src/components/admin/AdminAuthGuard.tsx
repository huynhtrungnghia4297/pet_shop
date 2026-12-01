'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

export function AdminAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const toast = useToast();
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !isAdmin) {
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        toast.warning(
          !isAuthenticated
            ? 'Vui lòng đăng nhập bằng tài khoản Quản trị để truy cập khu vực Admin.'
            : 'Tài khoản hiện tại không có quyền Quản trị. Vui lòng đăng nhập bằng tài khoản Admin.',
          'Yêu cầu quyền Quản trị'
        );
      }
      const nextUrl = pathname ? `?redirect=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${nextUrl}`);
    }
  }, [isAuthenticated, isAdmin, isLoading, pathname, router, toast]);

  if (isLoading || !isAuthenticated || !isAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F0F6FA] px-4">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-teal-500/15 bg-white/95 px-8 py-8 text-center shadow-[0_20px_50px_-12px_rgba(13,148,136,0.14)] backdrop-blur-xl">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-indigo-600 text-white shadow-md shadow-teal-500/25">
            <ShieldCheck className="h-6 w-6 animate-pulse" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-slate-900">
              {isLoading
                ? 'Đang xác thực phiên Quản trị PawPalace...'
                : 'Đang chuyển hướng về trang Đăng nhập...'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Khu vực quản trị chỉ dành cho tài khoản có quyền Admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
