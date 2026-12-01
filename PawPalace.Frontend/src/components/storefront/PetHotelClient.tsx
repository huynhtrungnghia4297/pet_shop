'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AirVent,
  ArrowRight,
  Calculator,
  Camera,
  Check,
  Crown,
  Images,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Trees,
  Utensils,
} from 'lucide-react';
import {
  FadeInUp,
  Floating3DElement,
  StaggerContainer,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import { RoomDetailModal } from '@/components/storefront/RoomDetailModal';
import { HOTEL_ROOMS } from '@/data/seedData';
import { calculateNights, formatVnd } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import { catalogService } from '@/services/catalogService';
import type { HotelRoomTier } from '@/types';

const AMENITIES = [
  {
    icon: AirVent,
    iconBg:
      'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md shadow-teal-500/25',
    title: 'Điều hòa & Lọc khí HEPA 24/7',
    description:
      'Nhiệt độ luôn duy trì lý tưởng 24–26°C cùng hệ thống lọc bụi mịn và khử mùi tự động.',
  },
  {
    icon: ShieldCheck,
    iconBg:
      'bg-gradient-to-br from-indigo-500 to-cyan-600 shadow-md shadow-indigo-500/25',
    title: 'Khu vực tách biệt Chó & Mèo',
    description:
      'Tầng riêng biệt hoàn toàn giữa khu chó và khu mèo, cách âm chuẩn giúp các bé nghỉ ngơi thư thái.',
  },
  {
    icon: Utensils,
    iconBg:
      'bg-gradient-to-br from-sky-500 to-teal-600 shadow-md shadow-sky-500/25',
    title: 'Thực đơn dinh dưỡng khoa học',
    description:
      'Phục vụ hạt cao cấp, pate tươi hấp hoặc chuẩn bị đúng khẩu phần riêng do ba mẹ mang theo.',
  },
  {
    icon: Trees,
    iconBg:
      'bg-gradient-to-br from-teal-600 to-emerald-600 shadow-md shadow-emerald-500/25',
    title: 'Sân chơi riêng sạch khuẩn',
    description:
      'Khu vận động trong nhà lót sàn chống trượt, nhân viên tương tác cùng bé 2 lượt mỗi ngày.',
  },
];

function getDefaultDateOffset(daysFromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().split('T')[0];
}

function getRoomCardTheme(roomId: string, isSelected: boolean) {
  if (roomId === 'hotel-camera-247') {
    return {
      outerWrapper: `rounded-3xl p-[2px] bg-gradient-to-br from-indigo-500 via-purple-500 to-teal-400 shadow-[0_24px_60px_-14px_rgba(79,70,229,0.22)] transition-all duration-300 hover:shadow-[0_28px_70px_-12px_rgba(79,70,229,0.3)] ${
        isSelected ? 'ring-4 ring-indigo-500/25' : ''
      }`,
      innerCard:
        'flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-2px)] bg-gradient-to-b from-white via-white to-indigo-50/40',
      topAccentBar:
        'h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-teal-400',
      badgeClass:
        'inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-1 text-xs font-bold text-white shadow-xs',
      priceClass: 'text-indigo-700',
      primaryBtnClass:
        'bg-gradient-to-r from-indigo-600 to-teal-600 text-white hover:from-indigo-700 hover:to-teal-700 shadow-md shadow-indigo-500/25',
      isPremium: true,
    };
  }

  if (roomId === 'hotel-vip') {
    return {
      outerWrapper: `rounded-3xl p-[1.5px] bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 shadow-[0_22px_55px_-12px_rgba(13,148,136,0.18)] transition-all duration-300 hover:shadow-[0_28px_66px_-12px_rgba(13,148,136,0.26)] ${
        isSelected ? 'ring-4 ring-teal-500/25' : ''
      }`,
      innerCard:
        'flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1.5px)] bg-white',
      topAccentBar:
        'h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400',
      badgeClass:
        'inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 px-3 py-1 text-xs font-bold text-white shadow-xs',
      priceClass: 'text-teal-700',
      primaryBtnClass:
        'bg-gradient-to-r from-teal-600 to-emerald-600 text-white hover:from-teal-700 hover:to-emerald-700 shadow-md shadow-teal-500/25',
      isPremium: false,
    };
  }

  return {
    outerWrapper: `rounded-3xl p-[1.5px] bg-gradient-to-br from-teal-500/30 via-teal-200/50 to-sky-400/30 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.13)] transition-all duration-300 hover:from-teal-500/50 hover:to-cyan-500/45 hover:shadow-[0_26px_60px_-12px_rgba(13,148,136,0.2)] ${
      isSelected ? 'ring-4 ring-teal-500/20' : ''
    }`,
    innerCard:
      'flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1.5px)] border border-teal-500/15 bg-white',
    topAccentBar: null,
    badgeClass:
      'inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700',
    priceClass: 'text-teal-700',
    primaryBtnClass:
      'bg-gradient-to-r from-teal-600 to-sky-600 text-white hover:from-teal-700 hover:to-sky-700 shadow-md shadow-teal-500/20',
    isPremium: false,
  };
}

export function PetHotelClient() {
  const [rooms, setRooms] = useState<HotelRoomTier[]>(HOTEL_ROOMS);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    HOTEL_ROOMS[1].id
  );
  const [checkIn, setCheckIn] = useState<string>(() => getDefaultDateOffset(1));
  const [checkOut, setCheckOut] = useState<string>(() =>
    getDefaultDateOffset(4)
  );
  const [detailRoom, setDetailRoom] = useState<HotelRoomTier | null>(null);
  const [hotelBookingCount, setHotelBookingCount] = useState<number | null>(
    null
  );
  const calculatorRef = useRef<HTMLElement>(null);

  const syncHotelStats = useCallback(async () => {
    const [bRes, rRes] = await Promise.all([
      bookingService.getAll(),
      catalogService.getHotelRooms(),
    ]);
    if (bRes.success) {
      const count = bRes.data.filter((b) => b.type === 'hotel').length;
      setHotelBookingCount(count);
    }
    if (rRes.success && rRes.data.length > 0) {
      setRooms(rRes.data);
    }
  }, []);

  useEffect(() => {
    void syncHotelStats();
    return bookingService.subscribe(() => {
      void syncHotelStats();
    });
  }, [syncHotelStats]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? rooms[0],
    [rooms, selectedRoomId]
  );

  const nights = useMemo(
    () => calculateNights(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const totalCost = nights * selectedRoom.pricePerNight;

  const handleCheckInChange = (val: string) => {
    setCheckIn(val);
    if (checkOut <= val) {
      const nextDay = new Date(val);
      nextDay.setDate(nextDay.getDate() + 1);
      setCheckOut(nextDay.toISOString().split('T')[0]);
    }
  };

  const handleSelectForEstimate = (roomId: string) => {
    setSelectedRoomId(roomId);
    setDetailRoom(null);
    window.setTimeout(() => {
      calculatorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      {/* B. 4 Elevated 3D Tilt Amenity Cards */}
      <section aria-labelledby="amenities-heading">
        <FadeInUp className="mb-10 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-white/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-teal-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>Tiêu chuẩn lưu trú 5 sao</span>
          </span>
          <h2
            id="amenities-heading"
            className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Tiện ích lưu trú chuẩn nghỉ dưỡng 5 sao
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            An tâm tuyệt đối trong mỗi chuyến công tác hay du lịch dài ngày của
            gia đình bạn.
          </p>
        </FadeInUp>

        <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {AMENITIES.map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.title}>
                <Tilt3DCard maxTilt={6} className="h-full rounded-2xl">
                  <div className="group flex h-full flex-col rounded-2xl border border-teal-500/15 bg-white p-6 ring-1 ring-white/80 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.12)] transition-all duration-300 hover:border-teal-500/30 hover:shadow-[0_26px_60px_-12px_rgba(13,148,136,0.18)]">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-xl text-white transition-all duration-300 group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:shadow-lg ${item.iconBg}`}
                    >
                      <Icon className="h-5.5 w-5.5" />
                    </span>
                    <h3 className="mt-4 text-base font-extrabold text-slate-900 transition-colors group-hover:text-teal-700">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </Tilt3DCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* C. 3 Room Tiers with Luxury Gradient Borders, 3D Tilt & Detail Popup Triggers */}
      <section aria-labelledby="rooms-heading" className="relative mt-20">
        {/* Soft Ambient Glow Orbs Behind the 3 Room Tiers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 top-16 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-indigo-500/12 blur-3xl"
        />

        <div className="relative z-10">
          <FadeInUp className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 shadow-2xs">
                Hệ thống hạng phòng cao cấp
              </span>
              <h2
                id="rooms-heading"
                className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900"
              >
                3 Hạng phòng Khách sạn Thú cưng
              </h2>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-sm text-slate-600">
                Bấm vào ảnh hoặc tên phòng để xem bộ ảnh góc phòng &amp; tiện
                nghi chi tiết.
              </p>
              {hotelBookingCount !== null && (
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>
                    Đồng bộ trực tiếp • {hotelBookingCount} lịch lưu trú đang
                    hoạt động
                  </span>
                </p>
              )}
            </div>
          </FadeInUp>

          <StaggerContainer className="grid gap-8 lg:grid-cols-3">
            {rooms.map((room) => {
              const isSelected = room.id === selectedRoomId;
              const theme = getRoomCardTheme(room.id, isSelected);
              const photoCount = room.galleryImages?.length || 1;

              return (
                <StaggerItem key={room.id}>
                  <Tilt3DCard maxTilt={4} className="h-full rounded-3xl">
                    <div className={`group h-full ${theme.outerWrapper}`}>
                      <article className={theme.innerCard}>
                        {/* Subtle Luminous Top Accent Strip for VIP & Camera 24/7 */}
                        {theme.topAccentBar && (
                          <div
                            aria-hidden="true"
                            className={theme.topAccentBar}
                          />
                        )}

                        {/* Pure Clean Clickable Photo Frame — Zero Text/Badges Inside Image */}
                        <button
                          type="button"
                          onClick={() => setDetailRoom(room)}
                          aria-label={`Xem chi tiết và bộ ảnh ${room.name}`}
                          className="relative block aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-100 text-left focus:outline-none"
                        >
                          <Image
                            src={room.imageUrl}
                            alt={`${room.name} tại Khách sạn thú cưng PawPalace`}
                            fill
                            sizes="(max-width: 1024px) 100vw, 33vw"
                            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          />
                        </button>

                        {/* Separated Info & Controls Below Image */}
                        <div className="flex flex-1 flex-col p-6">
                          {/* Gallery Detail Trigger Link — Cleanly Outside Image Frame */}
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className={theme.badgeClass}>
                              {room.id === 'hotel-camera-247' && (
                                <Crown className="h-3.5 w-3.5" />
                              )}
                              {room.id === 'hotel-vip' && (
                                <Sparkles className="h-3.5 w-3.5" />
                              )}
                              <span>{room.badge}</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => setDetailRoom(room)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/90 px-2.5 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-800"
                            >
                              <Images className="h-3.5 w-3.5" />
                              <span>Xem chi tiết &amp; {photoCount} ảnh</span>
                            </button>
                          </div>

                          {/* Clickable Room Title */}
                          <button
                            type="button"
                            onClick={() => setDetailRoom(room)}
                            className="cursor-pointer text-left focus:outline-none"
                          >
                            <h3 className="text-xl font-extrabold text-slate-900 transition-colors group-hover:text-teal-700">
                              {room.name}
                            </h3>
                          </button>

                          <p className="mt-1.5 text-sm text-slate-600">
                            {room.subtitle}
                          </p>

                          {/* Specs & Nightly Price */}
                          <div className="mt-4 flex items-center justify-between border-y border-slate-100 py-3.5">
                            <div className="flex items-baseline gap-1">
                              <span
                                className={`text-2xl font-extrabold ${theme.priceClass}`}
                              >
                                {formatVnd(room.pricePerNight)}
                              </span>
                              <span className="text-xs font-medium text-slate-500">
                                / đêm
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                              <Maximize2 className="h-3 w-3 text-teal-600" />
                              <span>{room.dimensions}</span>
                            </span>
                          </div>

                          <ul className="mt-4 flex-1 space-y-2.5">
                            {room.features.map((feat) => (
                              <li
                                key={feat}
                                className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
                              >
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-6 grid grid-cols-2 gap-2.5">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setSelectedRoomId(room.id)}
                              className={`rounded-xl px-3 py-2.5 text-xs font-bold transition-colors ${
                                isSelected
                                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300'
                                  : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50'
                              }`}
                            >
                              {isSelected ? 'Đang tính giá' : 'Chọn ước tính'}
                            </motion.button>
                            <motion.div whileTap={{ scale: 0.96 }}>
                              <Link
                                href={`/booking?type=hotel&room=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}`}
                                className={`flex w-full items-center justify-center rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${theme.primaryBtnClass}`}
                              >
                                Đặt phòng này
                              </Link>
                            </motion.div>
                          </div>
                        </div>
                      </article>
                    </div>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* D.1 Interactive Live Stay Cost Calculator (Elevated Glass Surface) */}
      <div className="relative mt-20">
        {/* Ambient Glow Orbs Behind Calculator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-10 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-16 h-64 w-64 rounded-full bg-indigo-500/12 blur-3xl"
        />

        <FadeInUp>
          <section
            ref={calculatorRef}
            id="stay-cost-calculator"
            aria-labelledby="calculator-heading"
            className="relative rounded-3xl border border-teal-500/20 bg-white/90 p-6 ring-1 ring-white/80 shadow-[0_24px_60px_-15px_rgba(13,148,136,0.14)] backdrop-blur-md sm:p-10"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1 text-xs font-bold text-indigo-700">
                  <Calculator className="h-4 w-4" />
                  <span>Công cụ ước tính chi phí trực tiếp</span>
                </div>
                <h2
                  id="calculator-heading"
                  className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
                >
                  Tính chi phí lưu trú khách sạn thú cưng
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Chọn ngày Check-in, Check-out và hạng phòng phù hợp để biết
                  ngay tổng chi phí dự kiến trước khi đặt lịch.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="calc-checkin"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      Ngày Check-in
                    </label>
                    <input
                      id="calc-checkin"
                      type="date"
                      value={checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-2xs transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-checkout"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      Ngày Check-out
                    </label>
                    <input
                      id="calc-checkout"
                      type="date"
                      min={checkIn}
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-2xs transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-room"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >
                      Hạng phòng
                    </label>
                    <select
                      id="calc-room"
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="w-full rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-2xs transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    >
                      {rooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Result Summary Card with Emerald -> Indigo Subtle Gradient */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-emerald-50/85 via-white to-indigo-50/90 p-6 shadow-lg shadow-teal-900/5 ring-1 ring-white">
                  <div className="flex items-center justify-between border-b border-teal-100/90 pb-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Hạng phòng đã chọn
                      </p>
                      <p className="mt-0.5 text-base font-extrabold text-slate-900">
                        {selectedRoom.name}
                      </p>
                    </div>
                    {selectedRoom.id === 'hotel-camera-247' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs">
                        <Camera className="h-3.5 w-3.5" />
                        HD 24/7
                      </span>
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Đơn giá mỗi đêm</span>
                      <span className="font-bold text-slate-900">
                        {formatVnd(selectedRoom.pricePerNight)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Số đêm lưu trú</span>
                      <span className="font-bold text-teal-700">
                        {nights} đêm
                      </span>
                    </div>
                    {selectedRoom.id === 'hotel-camera-247' && nights >= 3 && (
                      <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/90 px-3 py-2 text-xs font-semibold text-emerald-700">
                        Ưu đãi: Miễn phí gói Vệ sinh tai &amp; Cắt móng (lưu trú
                        từ 3 đêm).
                      </div>
                    )}
                    <div className="mt-2 flex items-baseline justify-between rounded-xl border border-indigo-200/60 bg-white/90 px-4 py-3.5 shadow-2xs">
                      <span className="text-sm font-bold text-slate-900">
                        Tổng chi phí dự kiến
                      </span>
                      <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 bg-clip-text text-2xl font-extrabold text-transparent">
                        {formatVnd(totalCost)}
                      </span>
                    </div>
                  </div>

                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                    className="mt-6"
                  >
                    <Link
                      href={`/booking?type=hotel&room=${selectedRoom.id}&checkIn=${checkIn}&checkOut=${checkOut}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition-all hover:shadow-xl hover:shadow-indigo-600/25"
                    >
                      <span>Đặt phòng ngay</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </section>
        </FadeInUp>
      </div>

      {/* D.2 Vivid 3D Gradient CTA Banner (Before Footer — 100% Synced with Home Page) */}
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
                <span>Giữ phòng nhanh chóng • Camera 24/7</span>
              </span>
              <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Yên tâm vi vu mọi hành trình — bé đã có PawPalace chăm sóc!
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-teal-50/95 sm:text-base">
                Đặt trước hạng phòng yêu thích để nhận ưu đãi hội viên đến 15%
                và miễn phí gói vệ sinh tai – móng khi lưu trú từ 3 đêm tại
                phòng Camera 24/7.
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <motion.div whileTap={{ scale: 0.96 }}>
                <Link
                  href={`/booking?type=hotel&room=${selectedRoom.id}&checkIn=${checkIn}&checkOut=${checkOut}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-teal-700 shadow-lg shadow-slate-900/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-teal-50"
                >
                  <span>Đặt phòng ngay</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div whileTap={{ scale: 0.96 }}>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/15 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/25"
                >
                  <span>Xem dịch vụ Spa</span>
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </FadeInUp>

      {/* Interactive Room Detail Lightbox / Modal (Preserved 100%) */}
      <RoomDetailModal
        room={detailRoom}
        checkIn={checkIn}
        checkOut={checkOut}
        onClose={() => setDetailRoom(null)}
        onSelectForEstimate={handleSelectForEstimate}
      />
    </div>
  );
}
