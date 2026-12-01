import type { ReactNode } from 'react';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { FloatingSocialButtons } from '@/components/common/FloatingSocialButtons';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export default function StorefrontLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F0F6FA]">
      <Navbar />
      <main className="relative flex-1 overflow-x-clip">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingSocialButtons />
    </div>
  );
}
