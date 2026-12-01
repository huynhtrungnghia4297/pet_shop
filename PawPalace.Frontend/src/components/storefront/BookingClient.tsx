'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Home,
  PawPrint,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Tilt3DCard } from '@/components/motion/MotionPrimitives';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/CustomSelect';
import { useToast } from '@/context/ToastContext';
import { HOTEL_ROOMS, SPA_SERVICES } from '@/data/seedData';
import { calculateNights, formatDateVi, formatVnd } from '@/lib/utils';
import { bookingService } from '@/services/bookingService';
import { catalogService } from '@/services/catalogService';
import type {
  BookingDto,
  BookingType,
  HotelRoomTier,
  SpaServicePackage,
} from '@/types';

const TIME_SLOTS = [
  '08:30',
  '09:30',
  '10:30',
  '13:30',
  '14:30',
  '15:30',
  '16:30',
  '18:00',
];

const PET_SPECIES_OPTIONS: CustomSelectOption<'dog' | 'cat'>[] = [
  { value: 'dog', label: 'Chó' },
  { value: 'cat', label: 'Mèo' },
];

const TIME_SLOT_OPTIONS: CustomSelectOption<string>[] = TIME_SLOTS.map(
  (slot) => ({
    value: slot,
    label: `${slot} — Khung giờ nhận bé`,
  })
);

const INPUT_CLASS =
  'w-full rounded-2xl border border-slate-200/80 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10';

const STEP_CARD_CLASS =
  'rounded-3xl border border-teal-500/15 bg-white/95 p-6 ring-1 ring-white/80 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.10)] backdrop-blur-md sm:p-7';

function getDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

const bookingSchema = z
  .object({
    type: z.enum(['spa', 'hotel']),
    petName: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên thú cưng')
      .max(50, 'Tên thú cưng tối đa 50 ký tự'),
    petSpecies: z.enum(['dog', 'cat']),
    petBreed: z
      .string()
      .trim()
      .min(2, 'Vui lòng nhập giống thú cưng (VD: Poodle, Mèo ALN)'),
    petWeightKg: z.coerce
      .number({ invalid_type_error: 'Vui lòng nhập cân nặng hợp lệ' })
      .min(0.5, 'Cân nặng tối thiểu 0.5kg')
      .max(80, 'Cân nặng tối đa 80kg'),
    healthNotes: z.string().max(400, 'Ghi chú tối đa 400 ký tự').optional(),
    serviceId: z.string().min(1, 'Vui lòng chọn gói dịch vụ hoặc hạng phòng'),
    appointmentDate: z.string().min(1, 'Vui lòng chọn ngày hẹn'),
    appointmentTime: z.string().optional(),
    checkOutDate: z.string().optional(),
    ownerName: z
      .string()
      .trim()
      .min(2, 'Vui lòng nhập họ tên chủ nuôi'),
    ownerPhone: z
      .string()
      .trim()
      .regex(
        /^(0|\+84)[3|5|7|8|9][0-9]{8}$/,
        'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678)'
      ),
    ownerEmail: z
      .string()
      .trim()
      .email('Email không đúng định dạng')
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'spa' && !data.appointmentTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Vui lòng chọn khung giờ Spa',
        path: ['appointmentTime'],
      });
    }
    if (data.type === 'hotel') {
      if (!data.checkOutDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng chọn ngày Check-out',
          path: ['checkOutDate'],
        });
      } else if (data.checkOutDate <= data.appointmentDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Ngày Check-out phải sau ngày Check-in ít nhất 1 đêm',
          path: ['checkOutDate'],
        });
      }
    }
  });

type BookingFormValues = z.infer<typeof bookingSchema>;

export function BookingClient() {
  const searchParams = useSearchParams();
  const initialType: BookingType =
    searchParams.get('type') === 'hotel' ? 'hotel' : 'spa';
  const paramService = searchParams.get('service');
  const paramRoom = searchParams.get('room');
  const paramPet = searchParams.get('pet') === 'cat' ? 'cat' : 'dog';
  const paramCheckIn = searchParams.get('checkIn') || getDateOffset(1);
  const paramCheckOut = searchParams.get('checkOut') || getDateOffset(3);

  const [createdBooking, setCreatedBooking] = useState<BookingDto | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [spaPackages, setSpaPackages] =
    useState<SpaServicePackage[]>(SPA_SERVICES);
  const [hotelRooms, setHotelRooms] = useState<HotelRoomTier[]>(HOTEL_ROOMS);
  const toast = useToast();

  useEffect(() => {
    let active = true;
    Promise.all([
      catalogService.getSpaPackages(),
      catalogService.getHotelRooms(),
    ]).then(([spaRes, roomRes]) => {
      if (!active) return;
      if (spaRes.success && spaRes.data.length > 0) {
        setSpaPackages(spaRes.data);
      }
      if (roomRes.success && roomRes.data.length > 0) {
        setHotelRooms(roomRes.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const defaultServiceId =
    initialType === 'hotel'
      ? HOTEL_ROOMS.find((r) => r.id === paramRoom)?.id ?? HOTEL_ROOMS[0].id
      : SPA_SERVICES.find((s) => s.id === paramService)?.id ??
        SPA_SERVICES.find((s) => s.petSpecies === paramPet)?.id ??
        SPA_SERVICES[0].id;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      type: initialType,
      petName: '',
      petSpecies: paramPet,
      petBreed: '',
      petWeightKg: 4.5,
      healthNotes: '',
      serviceId: defaultServiceId,
      appointmentDate: paramCheckIn,
      appointmentTime: '09:30',
      checkOutDate: paramCheckOut,
      ownerName: '',
      ownerPhone: '',
      ownerEmail: '',
    },
  });

  const activeType = watch('type');
  const petSpecies = watch('petSpecies');
  const serviceId = watch('serviceId');
  const petWeightKg = watch('petWeightKg') || 4;
  const appointmentDate = watch('appointmentDate');
  const appointmentTime = watch('appointmentTime') || '09:30';
  const checkOutDate = watch('checkOutDate') || '';

  const availableSpaPackages = useMemo(
    () => spaPackages.filter((s) => s.petSpecies === petSpecies),
    [spaPackages, petSpecies]
  );

  const serviceOptions = useMemo<CustomSelectOption<string>[]>(() => {
    if (activeType === 'spa') {
      return availableSpaPackages.map((pkg) => ({
        value: pkg.id,
        label: `${pkg.name} (${pkg.durationMinutes} phút)`,
      }));
    }
    return hotelRooms.map((room) => ({
      value: room.id,
      label: `${room.name} — ${formatVnd(room.pricePerNight)}/đêm`,
    }));
  }, [activeType, availableSpaPackages, hotelRooms]);

  // Sync serviceId when switching type or species
  useEffect(() => {
    if (activeType === 'spa') {
      const exists = availableSpaPackages.some((s) => s.id === serviceId);
      if (!exists && availableSpaPackages[0]) {
        setValue('serviceId', availableSpaPackages[0].id);
      }
    } else {
      const exists = hotelRooms.some((r) => r.id === serviceId);
      if (!exists && hotelRooms[0]) {
        setValue('serviceId', hotelRooms[0].id);
      }
    }
  }, [activeType, availableSpaPackages, hotelRooms, serviceId, setValue]);

  const pricingSummary = useMemo(() => {
    if (activeType === 'spa') {
      const pkg =
        spaPackages.find((s) => s.id === serviceId) ??
        availableSpaPackages[0] ??
        SPA_SERVICES[0];
      const weight = Number(petWeightKg) || 4;
      const matchedTier =
        pkg.tiers.find(
          (t) => weight >= t.minKg && (t.maxKg === null || weight <= t.maxKg)
        ) ?? pkg.tiers[0];
      return {
        serviceName: pkg.name,
        tierNote: `Hạng cân ${matchedTier.label}`,
        nights: undefined,
        estimatedPrice: matchedTier.price,
      };
    }

    const room =
      hotelRooms.find((r) => r.id === serviceId) ??
      hotelRooms[0] ??
      HOTEL_ROOMS[0];
    const nights = calculateNights(appointmentDate, checkOutDate);
    return {
      serviceName: room.name,
      tierNote: `${nights} đêm × ${formatVnd(room.pricePerNight)}`,
      nights,
      estimatedPrice: nights * room.pricePerNight,
    };
  }, [
    activeType,
    serviceId,
    petWeightKg,
    spaPackages,
    hotelRooms,
    availableSpaPackages,
    appointmentDate,
    checkOutDate,
  ]);

  const onSubmit = async (values: BookingFormValues) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await bookingService.create({
        type: values.type,
        petName: values.petName,
        petSpecies: values.petSpecies,
        petBreed: values.petBreed,
        petWeightKg: Number(values.petWeightKg),
        healthNotes: values.healthNotes || undefined,
        serviceId: values.serviceId,
        serviceName: pricingSummary.serviceName,
        appointmentDate: values.appointmentDate,
        appointmentTime:
          values.type === 'spa' ? values.appointmentTime : undefined,
        checkOutDate: values.type === 'hotel' ? values.checkOutDate : undefined,
        nights: pricingSummary.nights,
        estimatedPrice: pricingSummary.estimatedPrice,
        ownerName: values.ownerName,
        ownerPhone: values.ownerPhone,
        ownerEmail: values.ownerEmail || undefined,
      });

      if (res.success && res.data) {
        setCreatedBooking(res.data);
        toast.success(
          `Đã ghi nhận lịch hẹn ${res.data.bookingCode} cho bé ${res.data.petName}!`,
          'Đặt lịch thành công'
        );
      } else {
        const msg =
          res.message || 'Không thể gửi lịch hẹn lúc này. Vui lòng thử lại.';
        setSubmitError(msg);
        toast.error(msg, 'Đặt lịch chưa thành công');
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /*  Luxury 3D Tilt Confirmation Ticket Screen (Double Gradient Border)      */
  /* ------------------------------------------------------------------------ */
  if (createdBooking) {
    return (
      <div className="relative mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 top-12 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 bottom-12 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10"
        >
          <Tilt3DCard maxTilt={4} className="rounded-3xl">
            {/* Double-Layered Gradient Border: Emerald -> Cyan -> Indigo */}
            <div className="rounded-3xl bg-gradient-to-br from-emerald-400 via-cyan-500 to-indigo-600 p-[2px] shadow-[0_28px_70px_-15px_rgba(13,148,136,0.28)]">
              <div className="rounded-[calc(1.5rem-2px)] bg-white p-1.5">
                <div className="rounded-[calc(1.5rem-8px)] border border-teal-200/70 bg-gradient-to-b from-[#F0FDFA]/50 via-white to-[#EFF6FF]/40 p-7 sm:p-9">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-teal-500/30">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>

                  <div className="mt-5 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50 px-3.5 py-1 text-xs font-bold text-teal-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Đặt lịch thành công</span>
                    </span>
                    <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                      Cảm ơn {createdBooking.ownerName}!
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Lịch hẹn của bé{' '}
                      <strong className="text-slate-900">
                        {createdBooking.petName}
                      </strong>{' '}
                      đã được ghi nhận vào hệ thống PawPalace. Nhân viên tư vấn
                      sẽ liên hệ xác nhận trong vòng 15 phút.
                    </p>
                  </div>

                  {/* Booking Code Highlight Ticket Box */}
                  <div className="mt-6 rounded-2xl border border-indigo-200/70 bg-gradient-to-r from-emerald-50/80 via-cyan-50/60 to-indigo-50/80 p-5 text-center shadow-inner">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Mã đặt lịch của bạn
                    </p>
                    <p className="mt-1.5 bg-gradient-to-r from-teal-700 via-cyan-700 to-indigo-700 bg-clip-text text-3xl font-extrabold tracking-widest text-transparent">
                      {createdBooking.bookingCode}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      Chụp màn hình mã hẹn này để check-in nhanh tại quầy lễ tân
                    </p>
                  </div>

                  {/* Ticket Details */}
                  <dl className="mt-6 divide-y divide-teal-100/70 rounded-2xl border border-teal-100/80 bg-white/90 px-5 py-2 text-sm shadow-2xs">
                    <div className="flex justify-between gap-3 py-3">
                      <dt className="text-slate-500">Loại hình</dt>
                      <dd className="font-bold text-slate-900">
                        {createdBooking.type === 'spa'
                          ? 'Spa & Grooming'
                          : 'Khách sạn Thú cưng'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-3">
                      <dt className="text-slate-500">Dịch vụ / Hạng phòng</dt>
                      <dd className="text-right font-bold text-slate-900">
                        {createdBooking.serviceName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-3">
                      <dt className="text-slate-500">Thú cưng</dt>
                      <dd className="text-right font-bold text-slate-900">
                        {createdBooking.petName} (
                        {createdBooking.petSpecies === 'dog' ? 'Chó' : 'Mèo'}{' '}
                        {createdBooking.petBreed} • {createdBooking.petWeightKg}
                        kg)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 py-3">
                      <dt className="text-slate-500">Thời gian</dt>
                      <dd className="text-right font-bold text-slate-900">
                        {createdBooking.type === 'spa'
                          ? `${createdBooking.appointmentTime} — ${formatDateVi(createdBooking.appointmentDate)}`
                          : `${formatDateVi(createdBooking.appointmentDate)} → ${formatDateVi(createdBooking.checkOutDate || '')} (${createdBooking.nights} đêm)`}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-3.5">
                      <dt className="font-semibold text-slate-700">
                        Chi phí dự kiến
                      </dt>
                      <dd className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 bg-clip-text text-xl font-extrabold text-transparent">
                        {formatVnd(createdBooking.estimatedPrice)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setCreatedBooking(null);
                        reset();
                      }}
                      className="rounded-xl border border-teal-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 shadow-2xs transition-colors hover:bg-teal-50 hover:text-teal-800"
                    >
                      Đặt thêm lịch mới
                    </motion.button>
                    <motion.div whileTap={{ scale: 0.96 }}>
                      <Link
                        href="/admin/bookings"
                        className="inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition-colors hover:bg-indigo-700"
                      >
                        Xem lịch trong Quản trị Admin
                      </Link>
                    </motion.div>
                    <motion.div whileTap={{ scale: 0.96 }}>
                      <Link
                        href="/"
                        className="inline-flex rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition-all hover:brightness-105"
                      >
                        Về Trang chủ
                      </Link>
                    </motion.div>
                  </div>
                </div>
              </div>
            </div>
          </Tilt3DCard>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
      {/* Soft Ambient Orbs Behind Booking Form */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-24 h-80 w-80 rounded-full bg-indigo-500/12 blur-3xl"
      />

      {/* B. Glass Pill 2-Tab Switcher with Framer Motion layoutId */}
      <div className="relative z-10 mb-10 flex justify-center">
        <div
          role="tablist"
          aria-label="Chọn loại hình đặt lịch"
          className="inline-flex rounded-2xl border border-teal-500/15 bg-white/85 p-1.5 ring-1 ring-white/80 shadow-[0_16px_40px_-12px_rgba(13,148,136,0.12)] backdrop-blur-md"
        >
          {[
            {
              id: 'spa' as const,
              label: 'Đặt lịch Spa / Grooming',
              icon: Sparkles,
            },
            {
              id: 'hotel' as const,
              label: 'Đặt phòng Khách sạn',
              icon: Home,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeType === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setValue('type', tab.id)}
                className={`relative flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors sm:px-7 ${
                  active ? 'text-white' : 'text-slate-600 hover:text-teal-700'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bookingTabIndicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 shadow-md shadow-teal-600/25"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="relative z-10 grid gap-8 lg:grid-cols-12"
      >
        {/* C. Left Form Column (3 Elevated Glass Step Cards with CustomSelect) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Section 1: Pet Info (z-30 so CustomSelect floats over Section 2) */}
          <div className={`relative z-30 ${STEP_CARD_CLASS}`}>
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-teal-500/25">
                  <PawPrint className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    1. Thông tin thú cưng
                  </h2>
                  <p className="text-xs text-slate-500">
                    Giúp chuyên viên chuẩn bị dầu tắm, dụng cụ và không gian phù
                    hợp nhất cho bé.
                  </p>
                </div>
              </div>
              <span className="hidden rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200/70 sm:inline-block">
                Bước 1 / 3
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Tên bé <span className="text-teal-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Mochi, Bơ, Cà Phê..."
                  {...register('petName')}
                  className={INPUT_CLASS}
                />
                {errors.petName && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.petName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Loài <span className="text-teal-600">*</span>
                </label>
                <CustomSelect
                  value={petSpecies}
                  onChange={(val) =>
                    setValue('petSpecies', val, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  options={PET_SPECIES_OPTIONS}
                  ariaLabel="Chọn loài thú cưng"
                  size="md"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Giống thú cưng <span className="text-teal-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Poodle Toy, Corgi, Mèo Anh Lông Ngắn..."
                  {...register('petBreed')}
                  className={INPUT_CLASS}
                />
                {errors.petBreed && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.petBreed.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Cân nặng (kg) <span className="text-teal-600">*</span>
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="80"
                  {...register('petWeightKg')}
                  className={INPUT_CLASS}
                />
                {errors.petWeightKg && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.petWeightKg.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Ghi chú tình trạng sức khỏe / dị ứng / thói quen
                </label>
                <textarea
                  rows={3}
                  placeholder="VD: Bé có làn da nhạy cảm, sợ tiếng máy sấy lớn, hoặc đã tiêm đủ vaccine..."
                  {...register('healthNotes')}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Service & Schedule (z-20 so CustomSelect floats over Section 3) */}
          <div className={`relative z-20 ${STEP_CARD_CLASS}`}>
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/25">
                  <Clock className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    2.{' '}
                    {activeType === 'spa'
                      ? 'Chọn gói Spa & Ngày giờ hẹn'
                      : 'Chọn hạng phòng & Lịch lưu trú'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chi phí dự kiến được tự động tính minh bạch theo cân nặng
                    hoặc số đêm lưu trú.
                  </p>
                </div>
              </div>
              <span className="hidden rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200/70 sm:inline-block">
                Bước 2 / 3
              </span>
            </div>

            <div className="space-y-4">
              <div className="relative z-20">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  {activeType === 'spa'
                    ? 'Gói dịch vụ Spa'
                    : 'Hạng phòng Khách sạn'}{' '}
                  <span className="text-teal-600">*</span>
                </label>
                <CustomSelect
                  value={serviceId}
                  onChange={(val) =>
                    setValue('serviceId', val, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  options={serviceOptions}
                  ariaLabel={
                    activeType === 'spa'
                      ? 'Chọn gói dịch vụ Spa'
                      : 'Chọn hạng phòng Khách sạn'
                  }
                  size="md"
                />
              </div>

              {activeType === 'spa' ? (
                <div className="relative z-10 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Ngày hẹn Spa <span className="text-teal-600">*</span>
                    </label>
                    <input
                      type="date"
                      {...register('appointmentDate')}
                      className={INPUT_CLASS}
                    />
                    {errors.appointmentDate && (
                      <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                        {errors.appointmentDate.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Khung giờ <span className="text-teal-600">*</span>
                    </label>
                    <CustomSelect
                      value={appointmentTime}
                      onChange={(val) =>
                        setValue('appointmentTime', val, {
                          shouldValidate: true,
                          shouldDirty: true,
                        })
                      }
                      options={TIME_SLOT_OPTIONS}
                      ariaLabel="Chọn khung giờ Spa"
                      size="md"
                      icon={<Clock className="h-4 w-4" />}
                    />
                    {errors.appointmentTime && (
                      <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                        {errors.appointmentTime.message}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="relative z-10 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Ngày Check-in <span className="text-teal-600">*</span>
                    </label>
                    <input
                      type="date"
                      {...register('appointmentDate')}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Ngày Check-out <span className="text-teal-600">*</span>
                    </label>
                    <input
                      type="date"
                      {...register('checkOutDate')}
                      className={INPUT_CLASS}
                    />
                    {errors.checkOutDate && (
                      <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                        {errors.checkOutDate.message}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Owner Info */}
          <div className={`relative z-10 ${STEP_CARD_CLASS}`}>
            <div className="mb-6 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-600 text-white shadow-md shadow-indigo-500/25">
                  <User className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    3. Thông tin chủ nuôi
                  </h2>
                  <p className="text-xs text-slate-500">
                    Dùng để gửi mã xác nhận và cập nhật hình ảnh/video bé trong
                    suốt quá trình chăm sóc.
                  </p>
                </div>
              </div>
              <span className="hidden rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/70 sm:inline-block">
                Bước 3 / 3
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Họ và tên <span className="text-teal-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Nguyễn Minh Anh"
                  {...register('ownerName')}
                  className={INPUT_CLASS}
                />
                {errors.ownerName && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.ownerName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Số điện thoại <span className="text-teal-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-teal-600/70" />
                  <input
                    type="tel"
                    placeholder="0912345678"
                    {...register('ownerPhone')}
                    className={`${INPUT_CLASS} pl-10`}
                  />
                </div>
                {errors.ownerPhone && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.ownerPhone.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Email nhận hóa đơn điện tử (không bắt buộc)
                </label>
                <input
                  type="email"
                  placeholder="tenban@email.com"
                  {...register('ownerEmail')}
                  className={INPUT_CLASS}
                />
                {errors.ownerEmail && (
                  <p className="mt-1.5 text-xs font-semibold text-indigo-600">
                    {errors.ownerEmail.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* D. Right Sticky Elevated 3D Glass Summary Card */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 overflow-hidden rounded-3xl border border-teal-500/20 bg-white/95 ring-1 ring-white/90 shadow-[0_24px_60px_-15px_rgba(13,148,136,0.16)] backdrop-blur-md">
            {/* Luminous Top Gradient Accent Strip */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500"
            />

            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  Tóm tắt lịch hẹn
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700 ring-1 ring-teal-200/70">
                  <Sparkles className="h-3 w-3" />
                  <span>{activeType === 'spa' ? 'Spa' : 'Hotel 5★'}</span>
                </span>
              </div>

              {/* Highlighted Selected Info Box */}
              <div className="mt-4 space-y-3 rounded-2xl border border-teal-500/10 bg-gradient-to-br from-teal-50/80 via-emerald-50/40 to-indigo-50/40 p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Hình thức</span>
                  <span className="font-bold text-teal-800">
                    {activeType === 'spa' ? 'Spa / Grooming' : 'Khách sạn 24/7'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Gói chọn</span>
                  <span className="text-right font-bold text-slate-900">
                    {pricingSummary.serviceName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Định mức</span>
                  <span className="text-right font-semibold text-slate-700">
                    {pricingSummary.tierNote}
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t border-teal-200/50 pt-2.5">
                  <span className="text-slate-600">Thời gian</span>
                  <span className="text-right text-xs font-bold text-indigo-700">
                    {activeType === 'spa'
                      ? `${appointmentTime} • ${formatDateVi(appointmentDate)}`
                      : `${formatDateVi(appointmentDate)} → ${formatDateVi(checkOutDate)}`}
                  </span>
                </div>
              </div>

              {/* Total Estimated Cost with Emerald -> Indigo Gradient Typography */}
              <div className="mt-5 flex items-baseline justify-between border-t border-teal-100/80 pt-4">
                <span className="text-sm font-bold text-slate-700">
                  Tổng chi phí dự kiến
                </span>
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 bg-clip-text text-2xl font-extrabold text-transparent">
                  {formatVnd(pricingSummary.estimatedPrice)}
                </span>
              </div>

              <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50/90 px-3 py-2.5 text-xs text-slate-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>
                  Thanh toán trực tiếp tại PawPalace sau khi kiểm tra tình trạng
                  thực tế của bé.
                </span>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200/90 bg-rose-50/90 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              <motion.button
                type="submit"
                disabled={submitting}
                whileHover={submitting ? undefined : { y: -2 }}
                whileTap={submitting ? undefined : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CalendarCheck2 className="h-4.5 w-4.5" />
                <span>
                  {submitting
                    ? 'Đang gửi lịch hẹn...'
                    : 'Xác nhận đặt lịch ngay'}
                </span>
              </motion.button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
