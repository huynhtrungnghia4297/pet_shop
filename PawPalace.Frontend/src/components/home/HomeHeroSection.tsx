'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wind,
} from 'lucide-react';
import {
  AnimatedCounter,
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  ShimmerText,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';

const CERT_BADGES = [
  {
    icon: Stethoscope,
    label: 'Bác sĩ thú y 24/7',
    accent: 'text-sky-600 bg-sky-50 border-sky-200/80',
  },
  {
    icon: Camera,
    label: 'Camera trực tuyến',
    accent: 'text-teal-600 bg-teal-50 border-teal-200/80',
  },
  {
    icon: ShieldCheck,
    label: 'Sản phẩm chính hãng',
    accent: 'text-cyan-700 bg-cyan-50 border-cyan-200/80',
  },
];

interface HeroShowcasePhoto {
  id: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  tag: string;
  src: string;
  alt: string;
}

const HERO_PHOTOS: HeroShowcasePhoto[] = [
  {
    id: 'corgi-bath',
    title: 'Chó Corgi tắm bọt thảo dược',
    shortLabel: 'Corgi Spa',
    subtitle: 'Sữa tắm hữu cơ pH 6.8 • Khử mùi 5 ngày',
    tag: 'Spa Thảo Mộc',
    src: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1100&q=85',
    alt: 'Chó Corgi tắm bọt xà phòng thảo dược tại PawPalace',
  },
  {
    id: 'cat-relax',
    title: 'Mèo Anh lông ngắn thư giãn',
    shortLabel: 'Mèo ALN',
    subtitle: 'Khu tĩnh âm 100% tách biệt chó',
    tag: 'Khu Mèo Riêng',
    src: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1100&q=85',
    alt: 'Mèo Anh lông ngắn thư giãn tại không gian yên tĩnh PawPalace',
  },
  {
    id: 'poodle-grooming',
    title: 'Poodle cắt tỉa chuẩn Hàn',
    shortLabel: 'Poodle Hàn',
    subtitle: 'Tạo kiểu kéo Nhật • Stylist chứng chỉ quốc tế',
    tag: 'Grooming Pro',
    src: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1100&q=85',
    alt: 'Poodle cắt tỉa tạo kiểu chuẩn Hàn tại PawPalace',
  },
  {
    id: 'hotel-5star',
    title: 'Phòng khách sạn thú cưng 5 sao',
    shortLabel: 'Hotel 5★',
    subtitle: 'Lọc khí HEPA 25°C • Camera Full HD 24/7',
    tag: 'Pet Hotel 5★',
    src: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1100&q=85',
    alt: 'Phòng khách sạn thú cưng 5 sao sạch khuẩn tiện nghi tại PawPalace',
  },
];

const AUTO_SWITCH_MS = 4000;

const SATELLITE_STYLES = [
  {
    tiltClass: 'sm:-rotate-3 sm:-translate-y-2',
    bobY: [-4, 4, -4],
    bobDuration: 3.6,
    bobDelay: 0,
  },
  {
    tiltClass: 'sm:translate-y-1',
    bobY: [4, -4, 4],
    bobDuration: 4.1,
    bobDelay: 0.45,
  },
  {
    tiltClass: 'sm:rotate-3 sm:-translate-y-2',
    bobY: [-5, 4, -5],
    bobDuration: 3.8,
    bobDelay: 0.9,
  },
];

export function HomeHeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_PHOTOS.length);
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion]);

  const activePhoto = HERO_PHOTOS[activeIndex];
  const satellitePhotos = HERO_PHOTOS.map((photo, index) => ({
    photo,
    index,
  })).filter((entry) => entry.index !== activeIndex);

  const handlePrev = () => {
    setActiveIndex((prev) =>
      prev === 0 ? HERO_PHOTOS.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_PHOTOS.length);
  };

  return (
    <section className="bg-cool-mesh-hero relative overflow-hidden pb-16 pt-12 lg:pb-24 lg:pt-18">
      {/* Subtle Sky Dot Grid Background */}
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid pointer-events-none absolute inset-0 opacity-45"
      />

      {/* Floating Decorative 3D Orbs / Blobs in Cool Ice-Blue & Mint Tones */}
      <FloatingOrb
        delay={0}
        duration={9}
        yRange={18}
        xRange={14}
        className="absolute -left-24 top-8 h-96 w-96 rounded-full bg-sky-300/25 blur-3xl"
      />
      <FloatingOrb
        delay={1.5}
        duration={10.5}
        yRange={22}
        xRange={18}
        className="absolute -right-24 top-12 h-[28rem] w-[28rem] rounded-full bg-teal-300/25 blur-3xl"
      />
      <FloatingOrb
        delay={0.8}
        duration={8.5}
        yRange={14}
        xRange={10}
        className="absolute bottom-6 left-1/3 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl"
      />

      {/* Subtle Floating Geometric Glass Shapes for 3D Depth */}
      <Floating3DElement
        delay={0.4}
        duration={6.5}
        yRange={10}
        rotateRange={6}
        className="pointer-events-none absolute left-[5%] top-[16%] hidden h-14 w-14 rounded-2xl border border-sky-200/70 bg-white/40 shadow-lg shadow-sky-900/5 backdrop-blur-md xl:block"
      >
        <span className="sr-only" />
      </Floating3DElement>
      <Floating3DElement
        delay={1.8}
        duration={7.2}
        yRange={12}
        rotateRange={5}
        className="pointer-events-none absolute bottom-[12%] right-[5%] hidden h-12 w-12 rounded-full border border-teal-200/70 bg-teal-100/45 shadow-lg shadow-teal-900/5 backdrop-blur-md xl:block"
      >
        <span className="sr-only" />
      </Floating3DElement>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Gradient Headline, Badges, Dual CTAs & Live Counters */}
          <FadeInUp className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/90 bg-white/90 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-sm shadow-sky-900/5 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              <span>Hệ sinh thái chăm sóc thú cưng chuẩn 5 Sao</span>
            </div>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.14] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem]">
              Trải nghiệm{' '}
              <ShimmerText>Spa &amp; Khách sạn 5 Sao</ShimmerText> chuẩn y khoa
              cho bé cưng
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              PawPalace mang đến không gian thư giãn chuẩn Hàn Quốc với liệu
              trình tắm gội thảo mộc, khách sạn điều hòa lọc khí HEPA có Camera
              24/7 và cửa hàng dinh dưỡng 100% chính hãng.
            </p>

            {/* 3 Certification Badges */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              {CERT_BADGES.map((badge) => {
                const Icon = badge.icon;
                return (
                  <span
                    key={badge.label}
                    className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm shadow-sky-900/5 backdrop-blur-sm"
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${badge.accent}`}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    <span>{badge.label}</span>
                  </span>
                );
              })}
            </div>

            {/* 2 Primary CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/booking?type=spa"
                  className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-600 to-teal-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/25 transition-all duration-200 hover:from-sky-700 hover:to-teal-700 hover:shadow-xl hover:shadow-sky-600/30"
                >
                  <CalendarHeart className="h-4.5 w-4.5" />
                  <span>Đặt lịch Spa ngay</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href="/pet-hotel"
                  className="inline-flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-white/95 px-6 py-3.5 text-sm font-bold text-sky-700 shadow-md shadow-sky-900/5 backdrop-blur-sm transition-all duration-200 hover:border-sky-300 hover:bg-sky-50/90"
                >
                  <Building2 className="h-4.5 w-4.5 text-teal-600" />
                  <span>Xem Khách sạn thú cưng</span>
                </Link>
              </motion.div>
            </div>

            {/* Crisp White Elevated Metrics Strip */}
            <dl className="mt-10 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="home-card-glass rounded-2xl p-3.5 sm:p-4">
                <dt className="text-[11px] font-semibold text-slate-500 sm:text-xs">
                  Thú cưng hài lòng
                </dt>
                <dd className="mt-1 text-xl font-extrabold text-sky-600 sm:text-2xl">
                  <AnimatedCounter to={5000} suffix="+" />
                </dd>
              </div>
              <div className="home-card-glass rounded-2xl p-3.5 sm:p-4">
                <dt className="text-[11px] font-semibold text-slate-500 sm:text-xs">
                  Đánh giá 5 sao
                </dt>
                <dd className="mt-1 text-xl font-extrabold text-teal-600 sm:text-2xl">
                  <AnimatedCounter to={99} suffix="%" />
                </dd>
              </div>
              <div className="home-card-glass rounded-2xl p-3.5 sm:p-4">
                <dt className="text-[11px] font-semibold text-slate-500 sm:text-xs">
                  Giám sát an toàn
                </dt>
                <dd className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                  <AnimatedCounter to={24} suffix="/7" />
                </dd>
              </div>
            </dl>
          </FadeInUp>

          {/* Right Column: 3D Floating Photo Collage / Interactive Deck */}
          <FadeInUp delay={0.14} className="lg:col-span-6">
            <LayoutGroup id="hero-photo-deck">
              <div
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                className="relative pb-4 pt-9 sm:px-3"
              >
                {/* Soft Cool 3D Backlight Halo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-6 rounded-[2.25rem] bg-gradient-to-tr from-sky-400/25 via-cyan-300/15 to-teal-400/25 blur-2xl"
                />

                {/* Floating Status Badge 1: Top-Right Live Camera 24/7 (Strictly Above Frame) */}
                <Floating3DElement
                  delay={0}
                  duration={4.6}
                  yRange={5}
                  rotateRange={1.2}
                  className="pointer-events-none absolute right-1 top-0 z-30 sm:-right-2"
                >
                  <div className="glass-badge-3d flex items-center gap-2.5 rounded-2xl px-3.5 py-2">
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/30">
                      <Camera className="h-4.5 w-4.5" />
                      <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-500" />
                      </span>
                    </span>
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        Camera Full HD 24/7
                      </p>
                      <p className="text-[11px] font-semibold text-teal-700">
                        Trực tuyến qua điện thoại
                      </p>
                    </div>
                  </div>
                </Floating3DElement>

                {/* Floating Status Badge 2: Top-Left Spa Thảo Mộc pH 6.8 */}
                <Floating3DElement
                  delay={1.1}
                  duration={5.2}
                  yRange={6}
                  rotateRange={1.4}
                  className="pointer-events-none absolute left-1 top-2 z-30 hidden sm:block lg:-left-3"
                >
                  <div className="glass-badge-3d flex items-center gap-2.5 rounded-2xl px-3.5 py-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/30">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-extrabold text-slate-900">
                        Spa Thảo Mộc pH 6.8
                      </p>
                      <p className="text-[10px] font-semibold text-sky-700">
                        100% hữu cơ dịu nhẹ
                      </p>
                    </div>
                  </div>
                </Floating3DElement>

                {/* Floating Status Badge 3: Right Mid Verified Vet Pill (XL Screens) */}
                <Floating3DElement
                  delay={1.9}
                  duration={5.5}
                  yRange={5}
                  rotateRange={1.2}
                  className="pointer-events-none absolute -right-5 top-[42%] z-30 hidden xl:block"
                >
                  <div className="glass-badge-3d flex items-center gap-2 rounded-full px-3.5 py-2">
                    <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    <span className="text-xs font-bold text-slate-900">
                      Bác sĩ thú y đồng hành
                    </span>
                  </div>
                </Floating3DElement>

                {/* Main Center Interactive 3D Tilt Showcase Card */}
                <Tilt3DCard maxTilt={8} className="rounded-[2rem]">
                  <div className="home-card-surface rounded-[2rem] p-3.5 sm:p-4">
                    {/* Active Hero Photo with Smooth Framer Motion layoutId Transition */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.45rem] bg-sky-50">
                      <motion.div
                        key={activePhoto.id}
                        layoutId={`hero-photo-frame-${activePhoto.id}`}
                        transition={{
                          type: 'spring',
                          stiffness: 260,
                          damping: 26,
                        }}
                        className="relative h-full w-full"
                      >
                        <Image
                          src={activePhoto.src}
                          alt={activePhoto.alt}
                          fill
                          priority
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover"
                        />
                      </motion.div>

                      {/* Clean Frosted Category Tag (Bottom-Left Edge, Away from Pet Face) */}
                      <div className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-3 py-1 text-[11px] font-extrabold text-sky-800 shadow-md shadow-sky-900/10 backdrop-blur-md">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                        <span>{activePhoto.tag}</span>
                      </div>

                      {/* Quick Switch Arrows (Bottom-Right Edge) */}
                      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label="Ảnh trước"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/90 text-sky-700 shadow-md shadow-sky-900/10 backdrop-blur-md transition-transform hover:scale-105 hover:bg-white active:scale-95"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label="Ảnh tiếp theo"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/90 text-sky-700 shadow-md shadow-sky-900/10 backdrop-blur-md transition-transform hover:scale-105 hover:bg-white active:scale-95"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Caption + Auto-Play Slim Progress Bar */}
                    <div className="mt-3.5 rounded-2xl border border-sky-100 bg-gradient-to-r from-[#EFF8FF] via-[#F2FAFF] to-[#ECFEFF] px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-slate-900">
                            {activePhoto.title}
                          </p>
                          <p className="truncate text-xs font-medium text-slate-600">
                            {activePhoto.subtitle}
                          </p>
                        </div>
                        <div className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 ring-1 ring-sky-200/70 sm:inline-flex">
                          <Wind className="h-3.5 w-3.5 text-sky-600" />
                          <span>UV-C • HEPA 25°C</span>
                        </div>
                      </div>

                      {/* Smooth 4-Second Progress Track (transform scaleX only for 60fps) */}
                      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-sky-200/70">
                        {!isPaused && !prefersReducedMotion ? (
                          <motion.div
                            key={activePhoto.id}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: AUTO_SWITCH_MS / 1000,
                              ease: 'linear',
                            }}
                            style={{ transformOrigin: 'left center' }}
                            className="h-full w-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-teal-500"
                          />
                        ) : (
                          <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-sky-500 to-teal-500" />
                        )}
                      </div>
                    </div>
                  </div>
                </Tilt3DCard>

                {/* 3D Floating Satellite Cards Deck (Out-of-phase Bobbing + Click to Morph into Center) */}
                <div
                  style={{ perspective: '1000px' }}
                  className="relative z-20 mx-auto -mt-3 grid max-w-[94%] grid-cols-3 gap-2.5 sm:gap-4"
                >
                  {satellitePhotos.map(({ photo, index }, slotIdx) => {
                    const styleMeta = SATELLITE_STYLES[slotIdx];
                    return (
                      <motion.div
                        key={photo.id}
                        animate={
                          prefersReducedMotion
                            ? undefined
                            : { y: styleMeta.bobY }
                        }
                        transition={{
                          duration: styleMeta.bobDuration,
                          delay: styleMeta.bobDelay,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className={cn(
                          'will-change-transform',
                          styleMeta.tiltClass
                        )}
                      >
                        <motion.button
                          type="button"
                          onClick={() => setActiveIndex(index)}
                          whileHover={{ scale: 1.07, y: -4 }}
                          whileTap={{ scale: 0.96 }}
                          transition={{
                            type: 'spring',
                            stiffness: 360,
                            damping: 22,
                          }}
                          style={{ transform: 'translateZ(24px)' }}
                          aria-label={`Phóng to ảnh ${photo.title}`}
                          className="group w-full overflow-hidden rounded-2xl border-2 border-white bg-white/95 p-1.5 text-left shadow-xl shadow-sky-900/15 ring-1 ring-sky-200/90 backdrop-blur-md transition-colors hover:border-sky-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                        >
                          <motion.div
                            layoutId={`hero-photo-frame-${photo.id}`}
                            transition={{
                              type: 'spring',
                              stiffness: 260,
                              damping: 26,
                            }}
                            className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-sky-50"
                          >
                            <Image
                              src={photo.src}
                              alt={photo.alt}
                              fill
                              sizes="(max-width: 640px) 30vw, 180px"
                              className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                            />
                          </motion.div>
                          <div className="mt-1.5 flex items-center justify-between gap-1 px-1">
                            <span className="truncate text-[11px] font-extrabold text-slate-800 group-hover:text-sky-700">
                              {photo.shortLabel}
                            </span>
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 opacity-75 transition-transform group-hover:scale-125" />
                          </div>
                        </motion.button>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </LayoutGroup>
          </FadeInUp>
        </div>
      </div>
    </section>
  );
}
