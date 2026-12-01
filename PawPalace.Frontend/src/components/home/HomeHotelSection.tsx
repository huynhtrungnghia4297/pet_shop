'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BedDouble,
  Camera,
  CheckCircle2,
  Maximize2,
  ShieldCheck,
  Trees,
  Utensils,
  Wind,
} from 'lucide-react';
import {
  FadeInUp,
  FloatingOrb,
  StaggerContainer,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { cn } from '@/lib/utils';

const HOTEL_AMENITIES = [
  {
    icon: Wind,
    title: 'Điều hòa 2 chiều',
    desc: 'Ổn định 24–26°C & lọc khí HEPA',
    iconBg: 'from-sky-500 to-cyan-500',
  },
  {
    icon: Camera,
    title: 'Camera qua điện thoại',
    desc: 'Quan sát bé trực tuyến Full HD 24/7',
    iconBg: 'from-teal-500 to-emerald-500',
  },
  {
    icon: Utensils,
    title: 'Chế độ dinh dưỡng riêng',
    desc: 'Hạt nhập khẩu & pate tươi theo thực đơn',
    iconBg: 'from-blue-500 to-sky-600',
  },
  {
    icon: Trees,
    title: 'Khu vui chơi riêng biệt',
    desc: 'Tách khu Chó & Mèo giảm stress tuyệt đối',
    iconBg: 'from-cyan-600 to-teal-600',
  },
];

interface HomeHotelTier {
  id: string;
  bookingRoomId: string;
  name: string;
  tierTag: string;
  pricePerNight: string;
  dimensions: string;
  capacity: string;
  description: string;
  highlighted?: boolean;
  imageUrl: string;
  highlights: string[];
}

const HOTEL_TIERS: HomeHotelTier[] = [
  {
    id: 'standard',
    bookingRoomId: 'hotel-standard',
    name: 'Phòng Tiêu chuẩn',
    tierTag: 'Ấm cúng & Sạch khuẩn',
    pricePerNight: '220.000đ',
    dimensions: '1.0m × 1.0m × 1.2m',
    capacity: 'Tối đa 12kg',
    description:
      'Không gian gọn gàng, lát gạch kháng khuẩn chống trượt, lý tưởng cho các bé chó nhỏ và mèo lưu trú ngắn ngày.',
    imageUrl:
      'https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Điều hòa 2 chiều 24/7 & máy lọc khí HEPA',
      'Khử khuẩn phòng bằng tia UV-C mỗi ngày',
      '2 bữa ăn hạt cao cấp hoặc theo khẩu phần riêng',
      'Gửi ảnh & video cập nhật 2 lần/ngày qua Zalo',
    ],
  },
  {
    id: 'vip-panorama',
    bookingRoomId: 'hotel-vip',
    name: 'Phòng VIP Panorama',
    tierTag: 'Được yêu thích nhất',
    pricePerNight: '380.000đ',
    dimensions: '1.6m × 1.5m × 2.0m',
    capacity: 'Tối đa 25kg',
    highlighted: true,
    description:
      'Thiết kế vách kính cường lực Panorama cách âm thoáng sáng, rộng gấp đôi giúp các bé năng động tự do nghỉ ngơi.',
    imageUrl:
      'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Giường nệm Memory Foam êm ái + đồ chơi riêng',
      'Thực đơn nâng cấp 3 bữa (hạt + pate/thịt hấp)',
      'Dắt dạo sân chơi riêng 2 lượt/ngày cùng nhân viên',
      'Chải lông, vệ sinh mắt mũi nhẹ nhàng mỗi sáng',
    ],
  },
  {
    id: 'presidential',
    bookingRoomId: 'hotel-camera-247',
    name: 'Phòng Tổng thống',
    tierTag: 'VIP 5 Sao • Camera riêng',
    pricePerNight: '520.000đ',
    dimensions: '2.0m × 1.8m × 2.2m',
    capacity: 'Tối đa 40kg / 2–3 bé',
    description:
      'Hạng phòng Suite lớn nhất 3.6m² tích hợp tài khoản Camera Full HD riêng có đàm thoại 2 chiều để ba mẹ trò chuyện cùng bé.',
    imageUrl:
      'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80',
    highlights: [
      'Tài khoản Camera Full HD riêng xem 24/7 + mic 2 chiều',
      'Chế độ dinh dưỡng thiết kế riêng + nước lọc tuần hoàn',
      'Nhân viên kiểm tra sức khỏe 1-1 mỗi 3 giờ',
      'Miễn phí gói vệ sinh tai – móng khi ở từ 3 đêm',
    ],
  },
];

export function HomeHotelSection() {
  return (
    <section
      aria-labelledby="home-hotel-heading"
      className="bg-cool-mesh-mint relative overflow-hidden py-16 lg:py-20"
    >
      {/* Cool Ambient Floating Blobs */}
      <FloatingOrb
        delay={0.2}
        duration={11}
        yRange={20}
        xRange={14}
        className="absolute -left-24 top-20 h-96 w-96 rounded-full bg-teal-300/20 blur-3xl"
      />
      <FloatingOrb
        delay={1.4}
        duration={9.5}
        yRange={16}
        xRange={16}
        className="absolute -right-20 bottom-16 h-96 w-96 rounded-full bg-sky-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid-indigo pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <FadeInUp className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/90 bg-white/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-teal-700 shadow-sm shadow-sky-900/5">
            <BedDouble className="h-3.5 w-3.5 text-sky-600" />
            <span>Khách sạn Thú cưng 5 Sao</span>
          </span>
          <h2
            id="home-hotel-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Kỳ nghỉ dưỡng an tâm trọn vẹn cho bé yêu
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Dù ba mẹ đi công tác hay du lịch dài ngày, bé vẫn được tận hưởng
            không gian lưu trú chuẩn 5 sao sạch khuẩn, tiện nghi và luôn trong
            tầm mắt qua Camera trực tuyến.
          </p>
        </FadeInUp>

        {/* 4 Highlight Amenities Bar */}
        <StaggerContainer className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOTEL_AMENITIES.map((amenity) => {
            const Icon = amenity.icon;
            return (
              <StaggerItem key={amenity.title}>
                <div className="home-card-glass flex items-center gap-3.5 rounded-2xl p-4">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md shadow-sky-900/10 ${amenity.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">
                      {amenity.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {amenity.desc}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* 3 Hotel Room Tier Cards with Tilt3DCard */}
        <StaggerContainer className="mt-12 grid gap-8 lg:grid-cols-3">
          {HOTEL_TIERS.map((room) => (
            <StaggerItem key={room.id}>
              <Tilt3DCard maxTilt={6} className="h-full rounded-3xl">
                <article
                  className={cn(
                    'group home-card-surface flex h-full flex-col overflow-hidden rounded-3xl',
                    room.highlighted &&
                      'border-sky-400/90 ring-2 ring-sky-500/20'
                  )}
                >
                  {/* Room Image */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-sky-50">
                    <Image
                      src={room.imageUrl}
                      alt={`${room.name} tại Khách sạn thú cưng PawPalace`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-bold',
                          room.highlighted
                            ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-sm'
                            : 'border border-sky-200/80 bg-sky-50 text-sky-700'
                        )}
                      >
                        {room.tierTag}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                        <Maximize2 className="h-3.5 w-3.5 text-teal-600" />
                        {room.dimensions}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-extrabold text-slate-900 transition-colors group-hover:text-sky-700">
                      {room.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {room.description}
                    </p>

                    <div className="mt-4 inline-flex items-center gap-1.5 self-start rounded-lg bg-teal-50/90 px-2.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200/60">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Phù hợp: {room.capacity}</span>
                    </div>

                    {/* Amenities Checklist */}
                    <ul className="mt-4 flex-1 space-y-2.5 border-t border-sky-100 pt-4">
                      {room.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Price & Dual Actions */}
                    <div className="mt-6 border-t border-sky-100 pt-5">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-2xl font-extrabold text-sky-700">
                            {room.pricePerNight}
                          </span>
                          <span className="ml-1 text-xs font-medium text-slate-500">
                            / đêm
                          </span>
                        </div>
                        <Link
                          href="/pet-hotel"
                          className="text-xs font-bold text-teal-700 transition-colors hover:text-sky-700"
                        >
                          Xem ảnh phòng →
                        </Link>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        <Link
                          href="/pet-hotel"
                          className="inline-flex items-center justify-center rounded-xl border border-sky-200 bg-white px-3.5 py-2.5 text-xs font-bold text-sky-700 transition-colors hover:border-sky-300 hover:bg-sky-50"
                        >
                          Xem chi tiết
                        </Link>
                        <Link
                          href={`/booking?type=hotel&room=${room.bookingRoomId}`}
                          className={cn(
                            'inline-flex items-center justify-center gap-1 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white transition-all',
                            room.highlighted
                              ? 'bg-gradient-to-r from-sky-600 to-teal-600 shadow-md shadow-sky-600/25 hover:from-sky-700 hover:to-teal-700'
                              : 'bg-sky-600 shadow-sm shadow-sky-600/20 hover:bg-sky-700'
                          )}
                        >
                          <span>Đặt phòng</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              </Tilt3DCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
