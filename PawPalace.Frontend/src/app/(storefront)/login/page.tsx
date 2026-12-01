import { Suspense } from 'react';
import { LoginClient } from '@/components/auth/LoginClient';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Đăng nhập Thành viên PawPalace',
  description:
    'Đăng nhập tài khoản hội viên hoặc quản trị PawPalace để theo dõi điểm thưởng, hạng thẻ Silver/Gold/Diamond và quản lý hệ thống.',
  path: '/login',
});

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
