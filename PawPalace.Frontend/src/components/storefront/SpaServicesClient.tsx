'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  Cat,
  Check,
  ClipboardCheck,
  Clock,
  Dog,
  Droplets,
  HeartPulse,
  Scissors,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  FadeInUp,
  Floating3DElement,
  StaggerContainer,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { SPA_SERVICES } from '@/data/seedData';
import { cn, formatVnd } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import { catalogService } from '@/services/catalogService';
import type { SpaServicePackage } from '@/types';

const SPECIES_TABS = [
  { id: 'dog' as const, label: 'Dịch vụ cho Chó', icon: Dog },
  { id: 'cat' as const, label: 'Dịch vụ cho Mèo', icon: Cat },
];

const WEIGHT_TIER_HEADERS = [
  'Dưới 5kg',
  '5 – 10kg',
  '10 – 20kg',
  'Trên 20kg',
];

const SPA_CARE_STEPS = [
  {
    step: '01',
    icon: HeartPulse,
    title: 'Đón tiếp & Kiểm tra da lông',
    description:
      'Làm quen dịu nhẹ để bé thư thái, soi da, kiểm tra tai, móng và ghi nhận tình trạng dị ứng trước khi chăm sóc.',
    iconBg:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-teal-500/25',
  },
  {
    step: '02',
    icon: Droplets,
    title: 'Tắm gội thảo mộc pH 6.8',
    description:
      'Làm sạch sâu 2 lượt bằng sữa tắm hữu cơ yến mạch – hoa cúc, vắt tuyến hôi và xả dưỡng mềm mượt an toàn.',
    iconBg:
      'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/25',
  },
  {
    step: '03',
    icon: Scissors,
    title: 'Sấy ion âm & Tạo kiểu quốc tế',
    description:
      'Sấy tạo phồng bằng gió ấm êm dịu (lồng tĩnh âm cho mèo) và cắt tỉa thẩm mỹ bằng kéo Nhật khử khuẩn UV-C.',
    iconBg:
      'bg-gradient-to-br from-indigo-500 to-cyan-600 text-white shadow-md shadow-indigo-500/25',
  },
  {
    step: '04',
    icon: ClipboardCheck,
    title: 'Bàn giao & Lưu hồ sơ chăm sóc',
    description:
      'Xịt dưỡng bóng mượt, bàn giao bé cùng ba mẹ kiểm tra tổng thể và cập nhật nhật ký chăm sóc định kỳ.',
    iconBg:
      'bg-gradient-to-br from-teal-600 to-indigo-600 text-white shadow-md shadow-teal-600/25',
  },
];

export function SpaServicesClient() {
  const [selectedSpecies, setSelectedSpecies] = useState<'dog' | 'cat'>('dog');
  const [spaPackages, setSpaPackages] =
    useState<SpaServicePackage[]>(SPA_SERVICES);
  const [hoveredTierCol, setHoveredTierCol] = useState<number | null>(null);
  const [spaBookingCount, setSpaBookingCount] = useState<number | null>(null);

  const syncBookingStats = useCallback(async () => {
    const [bRes, pkgRes] = await Promise.all([
      bookingService.getAll(),
      catalogService.getSpaPackages(),
    ]);
    if (bRes.success) {
      const count = bRes.data.filter((b) => b.type === 'spa').length;
      setSpaBookingCount(count);
    }
    if (pkgRes.success && pkgRes.data.length > 0) {
      setSpaPackages(pkgRes.data);
    }
  }, []);

  useEffect(() => {
    void syncBookingStats();
    return bookingService.subscribe(() => {
      void syncBookingStats();
    });
  }, [syncBookingStats]);

  const filteredPackages = spaPackages.filter(
    (pkg) => pkg.petSpecies === selectedSpecies
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* B. Glass Pill Segmented Control (Dog / Cat) with layoutId */}
      <div className="flex flex-col items-center gap-3">
        <div
          role="tablist"
          aria-label="Chọn đối tượng thú cưng"
          className="inline-flex rounded-2xl border border-teal-500/15 bg-white/80 p-1.5 shadow-lg shadow-teal-900/5 ring-1 ring-white/80 backdrop-blur-md"
        >
          {SPECIES_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = selectedSpecies === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedSpecies(tab.id)}
                className={cn(
                  'relative flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-colors sm:px-8',
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:text-teal-700'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="spaSpeciesTabIndicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 shadow-md shadow-teal-600/25"
                  />
                )}
                <Icon className="relative z-10 h-4.5 w-4.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {spaBookingCount !== null && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              Đang mở đặt lịch trực tuyến • {spaBookingCount} lịch hẹn Spa đang
              được đồng bộ hệ thống
            </span>
          </p>
        )}
      </div>

      {/* C. Service Cards Grid with 3D Tilt & Strict Image/Text Separation */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedSpecies}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 grid gap-8 lg:grid-cols-2"
        >
          {filteredPackages.map((pkg) => {
            const startingPrice = Math.min(...pkg.tiers.map((t) => t.price));

            return (
              <Tilt3DCard
                key={pkg.id}
                maxTilt={5}
                className="h-full rounded-3xl"
              >
                <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-teal-500/15 bg-white ring-1 ring-white/80 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.12)] transition-all duration-300 hover:border-teal-500/30 hover:shadow-[0_26px_60px_-12px_rgba(13,148,136,0.18)]">
                  {/* Pure Clean Image Frame — Zero Overlaid Badges or Text */}
                  <div className="p-3.5 pb-0">
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100">
                      <Image
                        src={pkg.imageUrl}
                        alt={`${pkg.name} dành cho ${selectedSpecies === 'dog' ? 'Chó' : 'Mèo'} tại PawPalace`}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>
                  </div>

                  {/* Strictly Separated Content Below Image */}
                  <div className="flex flex-1 flex-col p-6 pt-5 sm:p-7 sm:pt-5">
                    {/* Clear Badge Hierarchy */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200/70">
                        <Clock className="h-3.5 w-3.5 text-teal-600" />
                        <span>Khoảng {pkg.durationMinutes} phút</span>
                      </span>
                      {pkg.popular && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm shadow-indigo-500/25">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Được chọn nhiều nhất</span>
                        </span>
                      )}
                    </div>

                    {/* Title & Starting Price Row */}
                    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-teal-700">
                        {pkg.name}
                      </h2>
                      <div className="text-right">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Chỉ từ{' '}
                        </span>
                        <span className="text-lg font-extrabold text-teal-700">
                          {formatVnd(startingPrice)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {pkg.tagline}
                    </p>

                    {/* Care Process Checklist */}
                    <ul className="mt-5 flex-1 space-y-2.5 border-t border-teal-100/70 pt-5">
                      {pkg.highlights.map((step) => (
                        <li
                          key={step}
                          className="flex items-start gap-2.5 text-sm text-slate-700"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Weight-Tier Pricing Mini Cards */}
                    <div className="mt-6 rounded-2xl border border-teal-200/60 bg-gradient-to-br from-[#F0FDFA] via-white to-[#EFF6FF]/70 p-4">
                      <p className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-800">
                        Bảng giá minh bạch theo hạng cân
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {pkg.tiers.map((tier) => (
                          <div
                            key={tier.label}
                            className="rounded-xl border border-teal-100/80 bg-white/95 px-2.5 py-2.5 text-center shadow-2xs transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                          >
                            <div className="text-[11px] font-semibold text-slate-500">
                              {tier.label}
                            </div>
                            <div className="mt-1 text-sm font-extrabold text-teal-700">
                              {formatVnd(tier.price)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Spring-Tap CTA Button */}
                    <div className="mt-6 pt-1">
                      <motion.div
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 20,
                        }}
                      >
                        <Link
                          href={`/booking?type=spa&service=${pkg.id}&pet=${pkg.petSpecies}`}
                          className={cn(
                            'flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-lg transition-all',
                            pkg.popular
                              ? 'bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 shadow-teal-600/25 hover:shadow-xl hover:shadow-teal-600/30'
                              : 'bg-gradient-to-r from-emerald-600 to-teal-600 shadow-teal-600/20 hover:from-emerald-700 hover:to-teal-700'
                          )}
                        >
                          <CalendarCheck2 className="h-4.5 w-4.5" />
                          <span>Đặt lịch gói này</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </motion.div>
                    </div>
                  </div>
                </article>
              </Tilt3DCard>
            );
          })}
        </motion.div>
      </AnimatePresence>

      {/* D.1 Transparent 4-Weight-Tier Summary Pricing Table (Elevated Gradient Glass Card) */}
      <div className="relative mt-20">
        {/* Ambient Glow Orbs Behind Pricing Table */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-10 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -right-16 h-64 w-64 rounded-full bg-indigo-500/12 blur-3xl"
        />

        <FadeInUp>
          <div className="relative rounded-3xl bg-gradient-to-br from-teal-400/40 via-cyan-300/30 to-indigo-400/40 p-[1.5px] shadow-[0_20px_50px_-12px_rgba(13,148,136,0.14)]">
            <div className="rounded-[calc(1.5rem-1.5px)] bg-white/95 p-6 backdrop-blur-md sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-700 ring-1 ring-teal-200/70">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Minh bạch 100%</span>
                  </span>
                  <h3 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
                    Bảng tổng hợp giá dịch vụ Spa cho{' '}
                    <span className="text-teal-700">
                      {selectedSpecies === 'dog' ? 'Chó' : 'Mèo'}
                    </span>
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Giá đã bao gồm sữa tắm thảo mộc hữu cơ pH 6.8 và khử khuẩn
                    dụng cụ UV-C, không phát sinh phụ phí ẩn.
                  </p>
                </div>

                <Link
                  href={`/booking?type=spa&pet=${selectedSpecies}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2 text-xs font-bold text-teal-700 transition-colors hover:border-teal-300 hover:bg-teal-100/70"
                >
                  <span>Đặt lịch nhanh</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-teal-100/90">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-teal-100 bg-gradient-to-r from-[#F0FDFA] via-slate-50 to-[#EFF6FF] text-xs font-bold uppercase tracking-wider text-slate-600">
                      <th className="px-5 py-4">Gói dịch vụ</th>
                      {WEIGHT_TIER_HEADERS.map((label, colIdx) => (
                        <th
                          key={label}
                          onMouseEnter={() => setHoveredTierCol(colIdx)}
                          onMouseLeave={() => setHoveredTierCol(null)}
                          className={cn(
                            'px-4 py-4 text-right transition-colors',
                            hoveredTierCol === colIdx &&
                              'bg-teal-50/80 text-teal-700'
                          )}
                        >
                          {label}
                        </th>
                      ))}
                      <th className="px-5 py-4 text-right">Đặt lịch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-teal-100/70">
                    {filteredPackages.map((pkg) => (
                      <tr
                        key={pkg.id}
                        className="group transition-colors hover:bg-teal-50/50"
                      >
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900 group-hover:text-teal-800">
                              {pkg.name}
                            </span>
                            {pkg.popular && (
                              <span className="rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                Hot
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Thời lượng ~{pkg.durationMinutes} phút
                          </p>
                        </td>

                        {pkg.tiers.map((tier, colIdx) => (
                          <td
                            key={tier.label}
                            onMouseEnter={() => setHoveredTierCol(colIdx)}
                            onMouseLeave={() => setHoveredTierCol(null)}
                            className={cn(
                              'px-4 py-4 text-right transition-colors',
                              hoveredTierCol === colIdx && 'bg-teal-50/70'
                            )}
                          >
                            <span className="inline-block rounded-lg border border-teal-100 bg-white px-2.5 py-1 text-xs font-extrabold text-teal-700 shadow-2xs transition-colors group-hover:border-teal-200">
                              {formatVnd(tier.price)}
                            </span>
                          </td>
                        ))}

                        <td className="px-5 py-4 text-right">
                          <motion.div
                            whileTap={{ scale: 0.95 }}
                            className="inline-block"
                          >
                            <Link
                              href={`/booking?type=spa&service=${pkg.id}&pet=${pkg.petSpecies}`}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/70 transition-all hover:bg-gradient-to-r hover:from-indigo-600 hover:to-teal-600 hover:text-white hover:ring-transparent"
                            >
                              <span>Chọn gói</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </motion.div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </FadeInUp>
      </div>

      {/* D.2 4-Step Care Process with 3D Tilt Cards (Synchronized with Home Page) */}
      <section aria-labelledby="spa-process-heading" className="mt-20">
        <FadeInUp className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 shadow-2xs">
            <ClipboardCheck className="h-3.5 w-3.5 text-teal-600" />
            <span>Quy trình 4 bước chuẩn y khoa</span>
          </span>
          <h3
            id="spa-process-heading"
            className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            An tâm tuyệt đối trong từng khoảnh khắc chăm sóc
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Mọi bước chăm sóc đều diễn ra trong không gian kính mở sạch khuẩn và
            được theo dõi chặt chẽ bởi kỹ thuật viên chuyên nghiệp.
          </p>
        </FadeInUp>

        <StaggerContainer className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SPA_CARE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.step}>
                <Tilt3DCard maxTilt={5} className="h-full rounded-3xl">
                  <div className="group surface-card-elevated flex h-full flex-col rounded-3xl p-6">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 ${item.iconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-xl bg-teal-50 px-3 py-1 text-xs font-extrabold tracking-wider text-teal-700 ring-1 ring-teal-200/70">
                        BƯỚC {item.step}
                      </span>
                    </div>
                    <h4 className="mt-5 text-base font-extrabold text-slate-900 transition-colors group-hover:text-teal-700">
                      {item.title}
                    </h4>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </Tilt3DCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* D.3 Vivid 3D Gradient CTA Banner with Floating Frosted Glass Orbs */}
      <FadeInUp className="mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 p-8 shadow-[0_28px_70px_-15px_rgba(13,148,136,0.38)] ring-1 ring-white/25 sm:p-12">
          {/* Floating Frosted Glass Geometric Orbs */}
          <Floating3DElement
            delay={0.2}
            duration={6}
            yRange={8}
            rotateRange={3}
            className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border border-white/25 bg-white/10 backdrop-blur-md"
          >
            <span className="sr-only" />
          </Floating3DElement>
          <Floating3DElement
            delay={1.4}
            duration={5.4}
            yRange={7}
            rotateRange={2.5}
            className="pointer-events-none absolute -bottom-14 left-10 h-36 w-36 rounded-full border border-white/20 bg-white/10 backdrop-blur-md"
          >
            <span className="sr-only" />
          </Floating3DElement>
          <Floating3DElement
            delay={0.8}
            duration={7}
            yRange={5}
            rotateRange={4}
            className="pointer-events-none absolute right-1/3 top-4 hidden h-16 w-16 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md md:block"
          >
            <span className="sr-only" />
          </Floating3DElement>

          <div className="relative z-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Đặt lịch nhanh chỉ 30 giây</span>
              </span>
              <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Sẵn sàng dành tặng bé một buổi Spa thư giãn chuẩn quốc tế?
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-teal-50/95 sm:text-base">
                Chọn khung giờ thuận tiện không cần chờ đợi, tích điểm hội viên
                lên đến 15% và nhận tư vấn miễn phí theo giống loài &amp; tình
                trạng da lông.
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <motion.div whileTap={{ scale: 0.96 }}>
                <Link
                  href={`/booking?type=spa&pet=${selectedSpecies}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-teal-700 shadow-lg shadow-slate-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-50"
                >
                  <span>Đặt lịch Spa ngay</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div whileTap={{ scale: 0.96 }}>
                <Link
                  href="/pet-hotel"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/15 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/25"
                >
                  <span>Xem phòng Khách sạn</span>
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </FadeInUp>
    </div>
  );
}
