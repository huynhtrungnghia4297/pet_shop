import {
  Camera,
  CheckCircle2,
  Home,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  ShimmerText,
} from '@/components/motion/MotionPrimitives';
import { JsonLd } from '@/components/seo/JsonLd';
import { PetHotelClient } from '@/components/storefront/PetHotelClient';
import { buildPageMetadata, buildPetStoreJsonLd } from '@/lib/seo';

export const metadata = buildPageMetadata({
  title: 'Khách Sạn Thú Cưng 24/7 Có Camera HD & Điều Hòa Lọc Khí',
  description:
    'Dịch vụ khách sạn lưu trú cho chó mèo tại PawPalace với 3 hạng phòng Standard, VIP Suite và Camera Riêng 24/7. Ước tính chi phí lưu trú trực tiếp ngay trên web.',
  path: '/pet-hotel',
});

export default function PetHotelPage() {
  return (
    <>
      <JsonLd data={buildPetStoreJsonLd()} />

      <div className="relative overflow-x-clip bg-gradient-to-b from-[#EFF6FF] via-[#F0F6FA] to-[#F0FDFA]">
        {/* Continuous Subtle Dot Grid Pattern Across Entire Page */}
        <div
          aria-hidden="true"
          className="bg-paw-dot-grid-indigo pointer-events-none absolute inset-0 opacity-35"
        />

        {/* Ambient Glow Orbs (Mint Emerald & Royal Indigo) */}
        <FloatingOrb
          delay={0}
          duration={10.5}
          yRange={16}
          xRange={14}
          className="absolute -left-24 top-8 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <FloatingOrb
          delay={1.4}
          duration={11}
          yRange={20}
          xRange={16}
          className="absolute -right-24 top-14 h-[26rem] w-[26rem] rounded-full bg-indigo-500/12 blur-3xl"
        />
        <FloatingOrb
          delay={0.8}
          duration={9.5}
          yRange={14}
          xRange={12}
          className="absolute left-1/3 top-[46%] h-80 w-80 rounded-full bg-teal-400/10 blur-3xl"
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
                    Khử Khuẩn UV-C 100%
                  </p>
                  <p className="text-[11px] font-semibold text-teal-700">
                    Lọc khí HEPA chuẩn y khoa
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
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/30">
                  <Camera className="h-4.5 w-4.5" />
                  <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  </span>
                </span>
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    Camera Theo Dõi 24/7
                  </p>
                  <p className="text-[11px] font-semibold text-indigo-700">
                    Full HD trực tuyến qua App
                  </p>
                </div>
              </div>
            </Floating3DElement>

            {/* Centered Hero Headline */}
            <div className="mx-auto max-w-2xl text-center">
              <FadeInUp>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white/95 px-4 py-1.5 text-xs font-bold text-indigo-700 shadow-sm shadow-indigo-900/5 backdrop-blur-md">
                  <Home className="h-3.5 w-3.5 text-teal-600" />
                  <span>Khách Sạn Thú Cưng 5 Sao • Giám Sát 24/7</span>
                </span>

                <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                  Khách sạn Thú cưng{' '}
                  <ShimmerText className="from-emerald-500 via-cyan-500 to-indigo-600">
                    PawPalace
                  </ShimmerText>
                </h1>

                <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Không gian nghỉ dưỡng khử khuẩn UV-C, tách biệt hoàn toàn khu
                  chó và khu mèo, theo dõi trực tuyến 24/7 giúp bạn yên tâm mọi
                  chuyến đi.
                </p>

                {/* Compact Trust Chips */}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    <span>Điều hòa 2 chiều 24–26°C</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Cập nhật Zalo 2 lần/ngày</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/70 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-sm">
                    <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                    <span>Tách biệt khu Chó &amp; Mèo</span>
                  </span>
                </div>
              </FadeInUp>
            </div>
          </div>
        </section>

        {/* INTERACTIVE AMENITIES, 3 ROOM TIERS, COST CALCULATOR & 3D CTA BANNER */}
        <div className="relative z-10">
          <PetHotelClient />
        </div>
      </div>
    </>
  );
}
