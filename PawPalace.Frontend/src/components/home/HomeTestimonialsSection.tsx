'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { CUSTOMER_REVIEWS } from '@/data/seedData';
import { cn } from '@/lib/utils';

interface EnrichedTestimonial {
  id: string;
  author: string;
  petName: string;
  petBreed: string;
  petAvatar: string;
  rating: number;
  serviceUsed: string;
  comment: string;
  date: string;
}

const TESTIMONIALS: EnrichedTestimonial[] = [
  {
    id: CUSTOMER_REVIEWS[0]?.id ?? 'rev-01',
    author: CUSTOMER_REVIEWS[0]?.author ?? 'Chị Nguyễn Minh Anh',
    petName: 'Bé Mochi',
    petBreed: 'Poodle Toy • 4kg',
    petAvatar:
      'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Cắt tỉa tạo kiểu chuẩn Hàn',
    comment:
      CUSTOMER_REVIEWS[0]?.comment ??
      'Không gian PawPalace cực kỳ sạch sẽ, thoáng mát và hoàn toàn không có mùi thú cưng. Bé Mochi về nhà thơm dịu mùi hoa cúc và lông cắt form Teddy rất đều.',
    date: CUSTOMER_REVIEWS[0]?.date ?? '18/11/2026',
  },
  {
    id: CUSTOMER_REVIEWS[1]?.id ?? 'rev-02',
    author: CUSTOMER_REVIEWS[1]?.author ?? 'Anh Trần Quốc Bảo',
    petName: 'Bé Bơ',
    petBreed: 'Mèo Anh Lông Ngắn • 5.5kg',
    petAvatar:
      'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Phòng Tổng thống • Camera 24/7',
    comment:
      CUSTOMER_REVIEWS[1]?.comment ??
      'Đi công tác 4 ngày mà hoàn toàn yên tâm vì mở app xem camera phòng bé lúc nào cũng rõ nét. Khu mèo tách biệt yên tĩnh nên bé ăn ngủ ngon lành, không bị stress.',
    date: CUSTOMER_REVIEWS[1]?.date ?? '14/11/2026',
  },
  {
    id: CUSTOMER_REVIEWS[2]?.id ?? 'rev-03',
    author: CUSTOMER_REVIEWS[2]?.author ?? 'Chị Lê Thảo Vy',
    petName: 'Bé Cà Phê',
    petBreed: 'Corgi Pembroke • 11.5kg',
    petAvatar:
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Massage thư giãn & Dưỡng lông',
    comment:
      CUSTOMER_REVIEWS[2]?.comment ??
      'Từ ngày chuyển sang tắm sục Ozone và mua hạt chính hãng ở PawPalace, lông Cà Phê giảm rụng hẳn và mượt hơn rõ rệt. Tư vấn tận tâm, minh bạch giá ngay trên web.',
    date: CUSTOMER_REVIEWS[2]?.date ?? '09/11/2026',
  },
  {
    id: 'rev-04',
    author: 'Anh Phạm Hoàng Nam',
    petName: 'Bé Bông',
    petBreed: 'Bichon Frise • 6kg',
    petAvatar:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Phòng VIP Panorama',
    comment:
      'Phòng VIP kính cường lực rất sáng và sạch, không hề bí bách. Nhân viên mỗi ngày đều gửi clip Bông chạy chơi ngoài sân riêng và lau khóe mắt rất cẩn thận.',
    date: '04/11/2026',
  },
  {
    id: 'rev-05',
    author: 'Chị Đỗ Ngọc Hân',
    petName: 'Bé Kuro',
    petBreed: 'Mèo Tai Cụp • 4.8kg',
    petAvatar:
      'https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Spa tĩnh âm riêng cho Mèo',
    comment:
      'Kuro rất sợ tiếng máy sấy lớn nhưng tới PawPalace có phòng mèo riêng và lồng sấy tĩnh âm nên bé nằm ngủ luôn. Nhân viên vệ sinh tai cực kỳ nhẹ tay.',
    date: '29/10/2026',
  },
  {
    id: 'rev-06',
    author: 'Chị Hoàng Lan Chi',
    petName: 'Bé Lulu',
    petBreed: 'Pomeranian • 3.1kg',
    petAvatar:
      'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    serviceUsed: 'Gói chăm sóc toàn diện VIP',
    comment:
      'Lần đầu đưa Lulu đi Spa mà ưng ý ngoài mong đợi. Stylist tư vấn tỉa dáng Boo bằng kéo giữ nguyên lớp lông lót, chụp ảnh studio xong nhìn bé như gấu bông vậy!',
    date: '21/10/2026',
  },
];

const PAGE_SIZE = 3;

export function HomeTestimonialsSection() {
  const [pageIndex, setPageIndex] = useState(0);
  const totalPages = Math.ceil(TESTIMONIALS.length / PAGE_SIZE);

  const visibleItems = TESTIMONIALS.slice(
    pageIndex * PAGE_SIZE,
    pageIndex * PAGE_SIZE + PAGE_SIZE
  );

  const handlePrev = () => {
    setPageIndex((prev) => (prev === 0 ? totalPages - 1 : prev - 1));
  };

  const handleNext = () => {
    setPageIndex((prev) => (prev === totalPages - 1 ? 0 : prev + 1));
  };

  return (
    <section
      aria-labelledby="home-testimonials-heading"
      className="bg-cool-mesh-hero relative overflow-hidden py-16 lg:py-20"
    >
      <FloatingOrb
        delay={0.3}
        duration={10}
        yRange={18}
        xRange={14}
        className="absolute -left-24 top-20 h-80 w-80 rounded-full bg-sky-300/25 blur-3xl"
      />
      <FloatingOrb
        delay={1.5}
        duration={9.5}
        yRange={16}
        xRange={16}
        className="absolute -right-24 bottom-24 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid-indigo pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Carousel Controls */}
        <FadeInUp className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-white/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 shadow-sm shadow-sky-900/5">
              <MessageSquareQuote className="h-3.5 w-3.5 text-teal-600" />
              <span>Đánh giá từ khách hàng</span>
            </span>
            <h2
              id="home-testimonials-heading"
              className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
            >
              Cảm nhận thật từ hàng nghìn ba mẹ thú cưng
            </h2>
            <p className="mt-2.5 text-base text-slate-600">
              Niềm tin của khách hàng là thước đo chuẩn xác nhất cho chất lượng
              dịch vụ Spa và Khách sạn 5 sao tại PawPalace.
            </p>
          </div>

          {/* Interactive Carousel Navigation */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPageIndex(idx)}
                  aria-label={`Xem trang đánh giá ${idx + 1}`}
                  className={cn(
                    'h-2.5 rounded-full transition-all duration-300',
                    pageIndex === idx
                      ? 'w-7 bg-gradient-to-r from-sky-600 to-teal-600'
                      : 'w-2.5 bg-sky-200 hover:bg-sky-300'
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Đánh giá trước"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-white text-sky-700 shadow-sm shadow-sky-900/5 transition-all hover:border-sky-300 hover:bg-sky-50 active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Đánh giá tiếp theo"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-white text-sky-700 shadow-sm shadow-sky-900/5 transition-all hover:border-sky-300 hover:bg-sky-50 active:scale-95"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </FadeInUp>

        {/* Animated Testimonials Carousel Grid */}
        <div className="mt-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={pageIndex}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-6 md:grid-cols-3"
            >
              {visibleItems.map((review) => (
                <Tilt3DCard
                  key={review.id}
                  maxTilt={5}
                  className="h-full rounded-3xl"
                >
                  <article className="home-card-surface flex h-full flex-col rounded-3xl p-6">
                    {/* Stars & Date */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-sky-500">
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-4 w-4 fill-sky-500 text-sky-500"
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200/70">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        <span>Đã trải nghiệm</span>
                      </span>
                    </div>

                    {/* Comment Quote */}
                    <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">
                      “{review.comment}”
                    </p>

                    {/* Service Pill */}
                    <div className="mt-4">
                      <span className="inline-block rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200/70">
                        {review.serviceUsed}
                      </span>
                    </div>

                    {/* Owner + Pet Info */}
                    <div className="mt-5 flex items-center gap-3 border-t border-sky-100 pt-4">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-sky-200">
                        <Image
                          src={review.petAvatar}
                          alt={review.petName}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-slate-900">
                          {review.author}
                        </p>
                        <p className="truncate text-xs font-medium text-slate-500">
                          <span className="font-bold text-teal-700">
                            {review.petName}
                          </span>{' '}
                          ({review.petBreed})
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-slate-400">
                        {review.date}
                      </span>
                    </div>
                  </article>
                </Tilt3DCard>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Vivid Cool 3D Gradient CTA Banner */}
        <FadeInUp className="mt-16">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 p-8 shadow-2xl shadow-sky-900/20 ring-1 ring-white/25 sm:p-12">
            {/* Floating Frosted Glass Orbs */}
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
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Đặt lịch trực tuyến chỉ 30 giây</span>
                </span>
                <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Dành tặng bé một buổi Spa thư giãn hay kỳ nghỉ 5 sao ngay hôm nay!
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-sky-50/95 sm:text-base">
                  Không cần chờ đợi, tích điểm hội viên lên đến 15% và nhận tư
                  vấn miễn phí từ chuyên viên theo giống loài &amp; da lông của
                  bé.
                </p>
              </div>

              <div className="flex flex-wrap gap-3.5">
                <Link
                  href="/booking?type=spa"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-sky-700 shadow-lg shadow-slate-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky-50 active:scale-[0.97]"
                >
                  <span>Đặt lịch Spa ngay</span>
                  <ArrowRight className="h-4 w-4 text-teal-600" />
                </Link>
                <Link
                  href="/pet-hotel"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/40 bg-white/15 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/25 active:scale-[0.97]"
                >
                  <span>Xem Khách sạn thú cưng</span>
                </Link>
              </div>
            </div>
          </div>
        </FadeInUp>
      </div>
    </section>
  );
}
