import { CheckCircle2, ShieldCheck, ShoppingBag, Sparkles, Truck } from 'lucide-react';
import {
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  ShimmerText,
} from '@/components/motion/MotionPrimitives';
import { ShopCatalogClient } from '@/components/storefront/ShopCatalogClient';
import { buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Cửa Hàng Thức Ăn, Sữa Tắm, Quần Áo & Đồ Chơi Thú Cưng',
  description:
    'Mua sắm thức ăn dinh dưỡng, sữa tắm thảo mộc, quần áo phụ kiện và đồ chơi chính hãng cho chó mèo tại PawPalace. Miễn phí giao hàng đơn từ 500.000₫.',
  path: '/shop',
});

export default function ShopPage() {
  return (
    <div className="relative overflow-x-clip bg-gradient-to-b from-[#F0FDFA] via-[#F0F6FA] to-[#EFF6FF]">
      {/* Continuous Subtle Dot Grid Pattern Across Entire Page */}
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid pointer-events-none absolute inset-0 opacity-35"
      />

      {/* Ambient Glow Orbs (Mint Emerald & Royal Indigo) */}
      <FloatingOrb
        delay={0}
        duration={10.5}
        yRange={16}
        xRange={14}
        className="absolute -left-24 top-6 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <FloatingOrb
        delay={1.3}
        duration={11}
        yRange={20}
        xRange={16}
        className="absolute -right-24 top-12 h-[26rem] w-[26rem] rounded-full bg-indigo-500/12 blur-3xl"
      />
      <FloatingOrb
        delay={0.8}
        duration={9.5}
        yRange={14}
        xRange={12}
        className="absolute left-1/3 top-[45%] h-80 w-80 rounded-full bg-teal-400/10 blur-3xl"
      />

      {/* HERO SECTION */}
      <section className="relative z-10 border-b border-teal-200/50 pb-14 pt-14 lg:pb-20 lg:pt-20">
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Left Margin Floating 3D Glass Badge (Desktop lg+) */}
          <Floating3DElement
            delay={0}
            duration={4.8}
            yRange={6}
            rotateRange={1.4}
            className="pointer-events-none absolute -top-4 left-2 z-20 hidden lg:flex xl:left-6 xl:top-4"
          >
            <div className="glass-badge-3d flex items-center gap-2.5 rounded-2xl border border-teal-100 bg-white/90 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-teal-500/30">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  100% Nhập Khẩu Chính Hãng
                </p>
                <p className="text-[11px] font-semibold text-teal-700">
                  Kiểm định an toàn cho chó mèo
                </p>
              </div>
            </div>
          </Floating3DElement>

          {/* Right Margin Floating 3D Glass Badge (Desktop lg+) */}
          <Floating3DElement
            delay={1.1}
            duration={5.2}
            yRange={7}
            rotateRange={1.5}
            className="pointer-events-none absolute -bottom-6 right-2 z-20 hidden lg:flex xl:bottom-2 xl:right-6"
          >
            <div className="glass-badge-3d flex items-center gap-2.5 rounded-2xl border border-teal-100 bg-white/90 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/30">
                <Truck className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-slate-900">
                  Giao Hỏa Tốc 2H Nội Thành
                </p>
                <p className="text-[11px] font-semibold text-indigo-700">
                  Miễn phí ship đơn từ 500.000₫
                </p>
              </div>
            </div>
          </Floating3DElement>

          {/* Centered Hero Headline */}
          <div className="mx-auto max-w-2xl text-center">
            <FadeInUp>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-white/95 px-4 py-1.5 text-xs font-bold text-teal-700 shadow-sm shadow-teal-900/5 backdrop-blur-md">
                <ShoppingBag className="h-3.5 w-3.5 text-emerald-600" />
                <span>100% Chính Hãng • Miễn Phí Ship Đơn Từ 500.000₫</span>
              </span>

              <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Cửa hàng{' '}
                <ShimmerText className="from-emerald-500 via-cyan-500 to-indigo-600">
                  Dinh dưỡng &amp; Phụ kiện
                </ShimmerText>{' '}
                Thú cưng
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Lọc nhanh theo danh mục, đối tượng chó mèo và khoảng giá để tìm
                đúng thức ăn, sữa tắm thảo mộc và phụ kiện bé yêu thích.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                  <span>Đổi trả dễ dàng 7 ngày</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                  <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
                  <span>Đồng bộ tồn kho thực tế</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                  <span>Tích điểm hội viên tự động</span>
                </span>
              </div>
            </FadeInUp>
          </div>
        </div>
      </section>

      {/* FILTER BAR, 3D PRODUCT GRID & SMART PAGINATION */}
      <div className="relative z-10">
        <ShopCatalogClient />
      </div>
    </div>
  );
}
