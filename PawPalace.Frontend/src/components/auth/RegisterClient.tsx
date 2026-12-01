'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Mail,
  PawPrint,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { MembershipBenefitsPanel } from '@/components/auth/MembershipBenefitsPanel';
import {
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  ShimmerText,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/CustomSelect';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const PET_SPECIES_OPTIONS: CustomSelectOption<'dog' | 'cat'>[] = [
  { value: 'dog', label: 'Chó' },
  { value: 'cat', label: 'Mèo' },
];

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự)'),
    phone: z
      .string()
      .trim()
      .regex(
        /^(0|\+84)[3|5|7|8|9][0-9]{8}$/,
        'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678)'
      ),
    email: z
      .string()
      .trim()
      .email('Email không đúng định dạng')
      .optional()
      .or(z.literal('')),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
    confirmPassword: z.string().min(6, 'Vui lòng xác nhận mật khẩu'),
    petName: z
      .string()
      .trim()
      .max(40, 'Tên thú cưng tối đa 40 ký tự')
      .optional(),
    petSpecies: z.enum(['dog', 'cat']),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const INPUT_CLASS =
  'w-full rounded-2xl border border-slate-200/80 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-500/10';

export function RegisterClient() {
  const router = useRouter();
  const { register: registerMember } = useAuth();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      petName: '',
      petSpecies: 'dog',
    },
  });

  const petSpecies = watch('petSpecies');

  const onSubmit = async (values: RegisterFormValues) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const res = await registerMember({
        fullName: values.fullName,
        phone: values.phone,
        email: values.email || undefined,
        password: values.password,
        petName: values.petName || undefined,
        petSpecies: values.petSpecies,
      });

      if (res.success && res.data) {
        toast.success(
          res.message ||
            'Đăng ký thành viên thành công! Bạn được tặng 100 điểm thưởng chào mừng.',
          'Chào mừng đến PawPalace Club'
        );
        router.push('/');
        router.refresh();
      } else {
        const msg = res.message || 'Không thể đăng ký lúc này.';
        setErrorMessage(msg);
        toast.error(msg, 'Đăng ký chưa thành công');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-5rem)] items-center overflow-x-clip bg-gradient-to-b from-[#F0FDFA] via-[#F0F6FA] to-[#EFF6FF] py-12 lg:py-16">
      {/* Continuous Subtle Dot Grid Background */}
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid pointer-events-none absolute inset-0 opacity-35"
      />

      {/* Ambient Glow Orbs */}
      <FloatingOrb
        delay={0}
        duration={10.5}
        yRange={18}
        xRange={14}
        className="absolute -left-24 top-12 h-96 w-96 rounded-full bg-emerald-500/[0.18] blur-3xl"
      />
      <FloatingOrb
        delay={1.3}
        duration={11.2}
        yRange={20}
        xRange={16}
        className="absolute -right-24 bottom-12 h-[28rem] w-[28rem] rounded-full bg-indigo-500/15 blur-3xl"
      />

      {/* Outer Floating 3D Glass Badges (Desktop xl+) */}
      <Floating3DElement
        delay={0.2}
        duration={5}
        yRange={6}
        rotateRange={1.4}
        className="pointer-events-none absolute left-6 top-14 z-20 hidden xl:flex"
      >
        <div className="flex items-center gap-2.5 rounded-2xl border border-teal-100 bg-white/85 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <Gift className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-extrabold text-slate-900">
              Tặng +100 điểm
            </p>
            <p className="text-[10px] font-semibold text-teal-700">
              Chào mừng hội viên mới
            </p>
          </div>
        </div>
      </Floating3DElement>

      <Floating3DElement
        delay={1.2}
        duration={5.4}
        yRange={7}
        rotateRange={1.5}
        className="pointer-events-none absolute bottom-14 right-6 z-20 hidden xl:flex"
      >
        <div className="flex items-center gap-2.5 rounded-2xl border border-teal-100 bg-white/85 px-3.5 py-2.5 shadow-lg backdrop-blur-md">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-sm">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-extrabold text-slate-900">
              Kích hoạt tức thì
            </p>
            <p className="text-[10px] font-semibold text-indigo-700">
              Hạng thẻ Silver miễn phí
            </p>
          </div>
        </div>
      </Floating3DElement>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <FadeInUp className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Column: 3D Interactive Membership Panel */}
          <div className="lg:col-span-5">
            <MembershipBenefitsPanel />
          </div>

          {/* Right Column: Elevated 3D Glass Registration Card */}
          <div className="lg:col-span-7">
            <Tilt3DCard
              maxTilt={2.5}
              scaleOnHover={1.005}
              glareColor="rgba(13, 148, 136, 0.14)"
              className="h-full rounded-3xl"
            >
              <div className="flex h-full flex-col justify-center overflow-hidden rounded-3xl border border-teal-500/15 bg-white/95 ring-1 ring-white/90 shadow-[0_24px_60px_-15px_rgba(13,148,136,0.14)] backdrop-blur-xl">
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="p-7 sm:p-10"
                >
                  {/* Top Pill & Mode Switcher */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50/90 px-3.5 py-1 text-xs font-bold text-teal-700">
                      <Gift className="h-3.5 w-3.5" />
                      <span>Tặng ngay +100 điểm thưởng</span>
                    </span>

                    <div className="inline-flex rounded-xl border border-teal-500/15 bg-slate-50/90 p-1 text-xs font-bold">
                      <Link
                        href="/login"
                        className="rounded-lg px-3 py-1 text-slate-600 transition-colors hover:text-teal-700"
                      >
                        Đăng nhập
                      </Link>
                      <span className="rounded-lg bg-gradient-to-r from-teal-600 to-emerald-600 px-3 py-1 text-white shadow-xs">
                        Đăng ký
                      </span>
                    </div>
                  </div>

                  <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                      Đăng ký Thành viên{' '}
                      <ShimmerText className="from-emerald-500 via-cyan-500 to-indigo-600">
                        PawPalace
                      </ShimmerText>
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                      Hoàn tất trong 30 giây để kích hoạt thẻ hội viên Silver và
                      tích điểm ngay hôm nay.
                    </p>
                  </div>

                  {errorMessage && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      role="alert"
                      className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200/90 bg-rose-50/90 px-4 py-3 text-xs font-semibold text-rose-800 shadow-2xs"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{errorMessage}</span>
                    </motion.div>
                  )}

                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                    className="mt-6 space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Họ và tên <span className="text-teal-600">*</span>
                        </label>
                        <div className="group relative">
                          <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-teal-600" />
                          <input
                            type="text"
                            placeholder="VD: Nguyễn Minh Anh"
                            {...register('fullName')}
                            className={INPUT_CLASS}
                          />
                        </div>
                        {errors.fullName && (
                          <p className="mt-1 text-xs font-semibold text-indigo-600">
                            {errors.fullName.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Số điện thoại <span className="text-teal-600">*</span>
                        </label>
                        <div className="group relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-teal-600" />
                          <input
                            type="tel"
                            placeholder="0912345678"
                            {...register('phone')}
                            className={INPUT_CLASS}
                          />
                        </div>
                        {errors.phone && (
                          <p className="mt-1 text-xs font-semibold text-indigo-600">
                            {errors.phone.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-slate-700">
                        Email (không bắt buộc)
                      </label>
                      <div className="group relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-teal-600" />
                        <input
                          type="email"
                          placeholder="ban@email.com"
                          {...register('email')}
                          className={INPUT_CLASS}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1 text-xs font-semibold text-indigo-600">
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Mật khẩu <span className="text-teal-600">*</span>
                        </label>
                        <div className="group relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-teal-600" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Tối thiểu 6 ký tự"
                            {...register('password')}
                            className={`${INPUT_CLASS} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-2.5 top-2 rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-teal-50 hover:text-teal-700"
                            aria-label={
                              showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'
                            }
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {errors.password && (
                          <p className="mt-1 text-xs font-semibold text-indigo-600">
                            {errors.password.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                          Xác nhận mật khẩu{' '}
                          <span className="text-teal-600">*</span>
                        </label>
                        <div className="group relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-teal-600" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Nhập lại mật khẩu"
                            {...register('confirmPassword')}
                            className={INPUT_CLASS}
                          />
                        </div>
                        {errors.confirmPassword && (
                          <p className="mt-1 text-xs font-semibold text-indigo-600">
                            {errors.confirmPassword.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Pet Info with CustomSelect */}
                    <div className="relative z-20 rounded-2xl border border-teal-200/70 bg-gradient-to-br from-[#F0FDFA]/90 via-white to-[#EFF6FF]/60 p-4">
                      <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-teal-800">
                        <PawPrint className="h-4 w-4 text-teal-600" />
                        <span>
                          Thông tin bé cưng của bạn (giúp cá nhân hóa ưu đãi)
                        </span>
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            Tên bé cưng
                          </label>
                          <input
                            type="text"
                            placeholder="VD: Mochi, Bơ, Bông..."
                            {...register('petName')}
                            className="w-full rounded-2xl border border-teal-500/20 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-all placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-slate-700">
                            Loài thú cưng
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
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      disabled={submitting}
                      whileHover={submitting ? undefined : { y: -2 }}
                      whileTap={submitting ? undefined : { scale: 0.97 }}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 20,
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 via-emerald-600 to-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <UserPlus className="h-4.5 w-4.5" />
                      <span>
                        {submitting
                          ? 'Đang tạo tài khoản...'
                          : 'Đăng ký & Nhận ngay 100 điểm thưởng'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </form>

                  <p className="mt-6 border-t border-teal-100/80 pt-5 text-center text-sm text-slate-600">
                    Đã là thành viên PawPalace?{' '}
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1 font-bold text-indigo-600 transition-colors hover:text-teal-700 hover:underline"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Đăng nhập ngay</span>
                    </Link>
                  </p>
                </motion.div>
              </div>
            </Tilt3DCard>
          </div>
        </FadeInUp>
      </div>
    </div>
  );
}
