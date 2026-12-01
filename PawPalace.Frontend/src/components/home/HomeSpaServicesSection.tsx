'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bath,
  Cat,
  Check,
  Clock,
  Crown,
  Droplets,
  HeartHandshake,
  Scissors,
  Sparkles,
} from 'lucide-react';
import {
  FadeInUp,
  FloatingOrb,
  StaggerContainer,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';

type SpaFilterCategory = 'all' | 'essential' | 'premium';

const FALLBACK_SPA_IMAGE =
  'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80';

interface HomeSpaPackage {
  id: string;
  bookingServiceId: string;
  petParam: 'dog' | 'cat';
  category: Exclude<SpaFilterCategory, 'all'>;
  title: string;
  badge: string;
  duration: string;
  priceFrom: string;
  summary: string;
  steps: string[];
  imageUrl: string;
  imageAlt: string;
  icon: typeof Bath;
  iconGradient: string;
}

const SPA_PACKAGES: HomeSpaPackage[] = [
  {
    id: 'herbal-bath',
    bookingServiceId: 'spa-dog-bath',
    petParam: 'dog',
    category: 'essential',
    title: 'Tắm gội khử mùi thảo dược',
    badge: 'Phổ biến',
    duration: '60 phút',
    priceFrom: 'Từ 220.000đ',
    summary:
      'Làm sạch sâu 10 bước với sữa tắm yến mạch & hoa cúc hữu cơ pH 6.8, loại bỏ mùi hôi và giúp lông bông tơi suốt 5 ngày.',
    steps: [
      'Kiểm tra da lông & gỡ rối trước khi tắm',
      'Tắm 2 lần thảo mộc hữu cơ + xả dưỡng mượt',
      'Sấy ion âm khóa ẩm & xịt dưỡng hương dịu nhẹ',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Dịch vụ tắm gội khử mùi thảo dược cho thú cưng tại PawPalace',
    icon: Bath,
    iconGradient: 'from-sky-500 to-cyan-600 shadow-sky-500/30',
  },
  {
    id: 'korean-grooming',
    bookingServiceId: 'spa-dog-grooming',
    petParam: 'dog',
    category: 'premium',
    title: 'Cắt tỉa tạo kiểu chuẩn Hàn',
    badge: 'Stylist Pro',
    duration: '110 phút',
    priceFrom: 'Từ 420.000đ',
    summary:
      'Tạo form dáng Teddy, Boo, Bichon hoặc cắt gọn thẩm mỹ hoàn toàn bằng kéo Nhật cao cấp bởi Stylist có chứng chỉ quốc tế.',
    steps: [
      'Trọn gói tắm vệ sinh & khử mùi 10 bước',
      'Tạo kiểu chuẩn tỷ lệ gương mặt từng giống bé',
      'Tặng ảnh check-in studio mini sau khi hoàn thiện',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1591769225440-811ad7d6eab3?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Cắt tỉa tạo kiểu lông chuẩn Hàn cho chó Poodle tại PawPalace',
    icon: Scissors,
    iconGradient: 'from-teal-500 to-emerald-600 shadow-teal-500/30',
  },
  {
    id: 'hygiene-care',
    bookingServiceId: 'spa-dog-hygiene',
    petParam: 'dog',
    category: 'essential',
    title: 'Vệ sinh tai - móng - tuyến hôi',
    badge: 'Định kỳ',
    duration: '25 phút',
    priceFrom: 'Từ 90.000đ',
    summary:
      'Chăm sóc vệ sinh nhanh gọn định kỳ giúp bé đi lại êm ái, ngăn ngừa viêm tai ngoài và khử triệt để mùi hôi khó chịu.',
    steps: [
      'Cắt mài móng tròn an toàn không chạm tủy',
      'Nhổ lông tai & vệ sinh dung dịch kháng khuẩn',
      'Vắt tuyến hôi & cạo gọn lông đệm bàn chân',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Chăm sóc vệ sinh tai, cắt mài móng và tuyến hôi an toàn cho cún',
    icon: Droplets,
    iconGradient: 'from-blue-500 to-sky-600 shadow-blue-500/30',
  },
  {
    id: 'massage-coat',
    bookingServiceId: 'spa-dog-herbal',
    petParam: 'dog',
    category: 'premium',
    title: 'Massage thư giãn & Dưỡng lông',
    badge: 'Sục Ozone',
    duration: '75 phút',
    priceFrom: 'Từ 340.000đ',
    summary:
      'Ngâm bồn sục Micro-Bubble Ozone kết hợp tinh dầu Argan và massage ấn huyệt giúp phục hồi da khô, giảm rụng lông rõ rệt.',
    steps: [
      'Sục khí Micro-Bubble diệt khuẩn sâu nang lông',
      'Ủ mặt nạ bùn khoáng & tinh chất Argan Silk',
      'Massage thư giãn giảm căng thẳng toàn thân',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Massage thư giãn và dưỡng lông mềm mượt bằng thảo dược cho thú cưng',
    icon: HeartHandshake,
    iconGradient: 'from-cyan-500 to-teal-600 shadow-cyan-500/30',
  },
  {
    id: 'vip-full-care',
    bookingServiceId: 'spa-dog-grooming',
    petParam: 'dog',
    category: 'premium',
    title: 'Gói chăm sóc toàn diện VIP',
    badge: 'Best Seller',
    duration: '135 phút',
    priceFrom: 'Từ 590.000đ',
    summary:
      'Trải nghiệm trọn gói đẳng cấp nhất: Tắm thảo dược, Sục Ozone dưỡng lông, Cắt tỉa chuẩn Hàn và Đánh răng Enzyme bạc hà.',
    steps: [
      'Full Combo Tắm thảo dược + Cắt tỉa tạo kiểu',
      'Sục Ozone dưỡng lông mượt & vệ sinh răng miệng',
      'Ưu tiên phòng chờ VIP & tặng bánh thưởng canxi',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Gói chăm sóc toàn diện VIP đẳng cấp 5 sao cho thú cưng',
    icon: Crown,
    iconGradient: 'from-sky-600 via-cyan-600 to-teal-600 shadow-sky-600/35',
  },
  {
    id: 'cat-silent-spa',
    bookingServiceId: 'spa-cat-bath',
    petParam: 'cat',
    category: 'essential',
    title: 'Spa tĩnh âm riêng cho Mèo',
    badge: 'Khu Mèo 100%',
    duration: '60 phút',
    priceFrom: 'Từ 250.000đ',
    summary:
      'Phòng chăm sóc cách âm hoàn toàn không tiếng chó sủa, tẩy dầu nhờn đuôi và sấy lồng tĩnh âm giúp các hoàng thượng thư thái.',
    steps: [
      'Tẩy dầu nhờn đuôi & làm sạch ố vàng dịu nhẹ',
      'Sữa tắm hữu cơ không hương liệu gắt an toàn',
      'Lồng sấy tĩnh âm cao cấp + tặng súp thưởng',
    ],
    imageUrl:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Dịch vụ Spa tĩnh âm riêng biệt thư giãn cho mèo tại PawPalace',
    icon: Cat,
    iconGradient: 'from-indigo-500 to-sky-600 shadow-indigo-500/30',
  },
];

const FILTER_TABS: { id: SpaFilterCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả gói (6)' },
  { id: 'essential', label: 'Tắm & Vệ sinh' },
  { id: 'premium', label: 'Tạo kiểu & VIP' },
];

function SpaHeaderImage({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      onError={() => {
        if (imgSrc !== FALLBACK_SPA_IMAGE) {
          setImgSrc(FALLBACK_SPA_IMAGE);
        }
      }}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
    />
  );
}

export function HomeSpaServicesSection() {
  const [activeFilter, setActiveFilter] = useState<SpaFilterCategory>('all');

  const visiblePackages =
    activeFilter === 'all'
      ? SPA_PACKAGES
      : SPA_PACKAGES.filter((pkg) => pkg.category === activeFilter);

  return (
    <section
      aria-labelledby="home-spa-heading"
      className="bg-cool-mesh-soft relative overflow-hidden py-16 lg:py-20"
    >
      {/* Decorative Cool Background Orbs */}
      <FloatingOrb
        delay={0.4}
        duration={10}
        yRange={18}
        xRange={12}
        className="absolute -right-24 top-16 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl"
      />
      <FloatingOrb
        delay={1.6}
        duration={9.5}
        yRange={16}
        xRange={14}
        className="absolute -left-24 bottom-12 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Filter Pills */}
        <FadeInUp className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 shadow-sm shadow-sky-900/5">
              <Sparkles className="h-3.5 w-3.5 text-teal-600" />
              <span>Dịch vụ Spa &amp; Chăm sóc</span>
            </span>
            <h2
              id="home-spa-heading"
              className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
            >
              Liệu trình làm đẹp chuẩn Hàn &amp; y khoa
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Mỗi gói dịch vụ đều minh bạch quy trình, thời gian thực hiện và sử
              dụng 100% mỹ phẩm hữu cơ nhập khẩu dịu nhẹ cho da thú cưng.
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div className="inline-flex self-start rounded-2xl border border-sky-200/80 bg-white/85 p-1.5 shadow-sm shadow-sky-900/5 backdrop-blur-md lg:self-auto">
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={cn(
                    'rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 sm:text-sm',
                    isActive
                      ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-md shadow-sky-600/20'
                      : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </FadeInUp>

        {/* Service Package Cards Grid with Visual Header Photos & 3D Tilt */}
        <StaggerContainer
          key={activeFilter}
          className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3"
        >
          {visiblePackages.map((pkg) => {
            const Icon = pkg.icon;
            const isBestSeller = pkg.id === 'vip-full-care';

            return (
              <StaggerItem key={pkg.id}>
                <Tilt3DCard maxTilt={6} className="h-full rounded-3xl">
                  <article
                    className={cn(
                      'group home-card-surface relative flex h-full flex-col overflow-hidden rounded-3xl',
                      isBestSeller &&
                        'border-sky-400/90 ring-2 ring-sky-500/15'
                    )}
                  >
                    {/* Crisp Header Photo Frame with Hover Zoom & Frosted Corner Badges */}
                    <div className="relative h-48 w-full overflow-hidden bg-sky-100">
                      <SpaHeaderImage src={pkg.imageUrl} alt={pkg.imageAlt} />

                      {/* Subtle Bottom Cool Edge Gradient for Seamless Medallion Blend */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900/20 to-transparent"
                      />

                      {/* Top-Left Frosted Duration Pill */}
                      <span className="absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/85 px-3 py-1 text-[11px] font-bold text-slate-800 shadow-sm shadow-sky-900/10 backdrop-blur-md">
                        <Clock className="h-3 w-3 text-sky-600" />
                        <span>{pkg.duration}</span>
                      </span>

                      {/* Top-Right Frosted Highlight Tag */}
                      <span
                        className={cn(
                          'absolute right-3.5 top-3.5 z-10 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-sm backdrop-blur-md',
                          isBestSeller
                            ? 'border border-sky-300/60 bg-gradient-to-r from-sky-600/95 to-teal-600/95 text-white'
                            : 'border border-white/80 bg-white/85 text-teal-700'
                        )}
                      >
                        {pkg.badge}
                      </span>
                    </div>

                    {/* Card Content Area with Overlapping Circular Icon Medallion */}
                    <div className="relative flex flex-1 flex-col px-6 pb-6 pt-0">
                      {/* Circular Service Icon Medallion Straddling Image & Text */}
                      <div className="-mt-6 mb-3 flex items-center justify-between">
                        <span
                          className={`relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-lg ring-4 ring-white transition-transform duration-300 group-hover:scale-110 ${pkg.iconGradient}`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>

                      {/* Title & Summary */}
                      <h3 className="text-lg font-extrabold text-slate-900 transition-colors group-hover:text-sky-700">
                        {pkg.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {pkg.summary}
                      </p>

                      {/* Short Process Checklist */}
                      <ul className="mt-4 flex-1 space-y-2 border-t border-sky-100/90 pt-4">
                        {pkg.steps.map((step) => (
                          <li
                            key={step}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                          >
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-teal-200/70">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Footer: Reference Price + Quick Book Button */}
                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-sky-100 pt-4">
                        <div>
                          <p className="text-[11px] font-medium text-slate-500">
                            Giá tham khảo
                          </p>
                          <p className="text-lg font-extrabold text-sky-700">
                            {pkg.priceFrom}
                          </p>
                        </div>

                        <motion.div
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.96 }}
                        >
                          <Link
                            href={`/booking?type=spa&service=${pkg.bookingServiceId}&pet=${pkg.petParam}`}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all',
                              isBestSeller
                                ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-md shadow-sky-600/25 hover:from-sky-700 hover:to-teal-700'
                                : 'border border-sky-200 bg-sky-50/90 text-sky-700 hover:border-sky-300 hover:bg-sky-600 hover:text-white'
                            )}
                          >
                            <span>Đặt lịch nhanh</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </motion.div>
                      </div>
                    </div>
                  </article>
                </Tilt3DCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* Bottom CTA to Full Service Pricing Page */}
        <FadeInUp delay={0.1} className="mt-10 text-center">
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-2xl border border-sky-200 bg-white/95 px-6 py-3 text-sm font-bold text-sky-700 shadow-md shadow-sky-900/5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-sky-50"
          >
            <span>Xem bảng giá chi tiết theo cân nặng &amp; giống loài</span>
            <ArrowRight className="h-4 w-4 text-teal-600" />
          </Link>
        </FadeInUp>
      </div>
    </section>
  );
}
