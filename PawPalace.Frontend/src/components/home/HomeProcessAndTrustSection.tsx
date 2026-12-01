'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import {
  AnimatedCounter,
  FadeInUp,
  Floating3DElement,
  FloatingOrb,
  StaggerContainer,
  StaggerItem,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';

const STATS_HIGHLIGHTS = [
  {
    value: 5000,
    suffix: '+',
    label: 'Thú cưng hài lòng',
    sub: 'Được chăm sóc định kỳ mỗi năm',
  },
  {
    value: 99,
    suffix: '%',
    label: 'Đánh giá 5 sao',
    sub: 'Từ cộng đồng ba mẹ nuôi chó mèo',
  },
  {
    value: 24,
    suffix: '/7',
    label: 'Giám sát an toàn',
    sub: 'Camera Full HD & trực thú y',
  },
  {
    value: 100,
    suffix: '%',
    label: 'Sản phẩm chính hãng',
    sub: 'Hữu cơ dịu nhẹ chuẩn pH 6.8',
  },
];

const CARE_PROCESS_STEPS = [
  {
    step: '01',
    title: 'Đón tiếp & Tư vấn',
    description:
      'Làm quen nhẹ nhàng để bé thư thái, lắng nghe thói quen sinh hoạt, tình trạng dị ứng và lập hồ sơ chăm sóc riêng.',
    icon: UserCheck,
    gradient: 'from-sky-500 to-cyan-500 shadow-sky-500/25',
  },
  {
    step: '02',
    title: 'Kiểm tra sức khỏe',
    description:
      'Kiểm tra tổng quát da lông, tai, móng và dấu hiệu nhạy cảm dưới sự theo dõi của đội ngũ kỹ thuật viên & bác sĩ thú y.',
    icon: HeartPulse,
    gradient: 'from-teal-500 to-emerald-500 shadow-teal-500/25',
  },
  {
    step: '03',
    title: 'Chăm sóc chuyên sâu',
    description:
      'Thực hiện liệu trình Spa thảo mộc hoặc lưu trú phòng lọc khí HEPA chuẩn 5 sao, gửi ảnh & video cập nhật minh bạch.',
    icon: Sparkles,
    gradient: 'from-cyan-600 to-sky-600 shadow-cyan-600/25',
  },
  {
    step: '04',
    title: 'Bàn giao minh bạch',
    description:
      'Cùng ba mẹ kiểm tra thành quả, hướng dẫn cách dưỡng lông tại nhà và lưu lịch sử chăm sóc cho những lần ghé sau.',
    icon: ClipboardCheck,
    gradient: 'from-sky-600 to-teal-600 shadow-sky-600/25',
  },
];

interface QualityCommitmentItem {
  code: string;
  tag: string;
  title: string;
  description: string;
  highlight: string;
  icon: typeof ShieldCheck;
  iconBg: string;
  delay: number;
}

const LEFT_COLUMN_COMMITMENTS: QualityCommitmentItem[] = [
  {
    code: '01',
    tag: 'Vệ sinh y khoa',
    icon: ShieldCheck,
    title: 'Khử khuẩn UV-C chuẩn y khoa',
    description:
      '100% kéo Nhật, tông đơ, khăn tắm và phòng lưu trú đều được tiệt trùng bằng tia UV-C ngay sau mỗi lượt bé, phòng tránh tuyệt đối lây nhiễm chéo.',
    highlight: 'Tiệt trùng 100% sau mỗi lượt',
    iconBg: 'from-sky-600 to-cyan-600 shadow-sky-600/25',
    delay: 0.06,
  },
  {
    code: '03',
    tag: 'Giám sát mở',
    icon: Camera,
    title: 'Minh bạch Camera trực tuyến',
    description:
      'Khu Spa thiết kế cửa kính trong suốt và toàn bộ phòng Khách sạn trang bị Camera Full HD giúp ba mẹ quan sát bé mọi lúc trên điện thoại.',
    highlight: 'Full HD 24/7 không điểm mù',
    iconBg: 'from-blue-600 to-sky-600 shadow-blue-600/25',
    delay: 0.2,
  },
];

const RIGHT_COLUMN_COMMITMENTS: QualityCommitmentItem[] = [
  {
    code: '02',
    tag: 'Đồng hành chuyên môn',
    icon: Stethoscope,
    title: 'Bác sĩ thú y hỗ trợ 24/7',
    description:
      'Đội ngũ bác sĩ thú y túc trực kiểm tra da lông, nhịp tim đầu vào và kịp thời tư vấn, chăm sóc chuyên biệt cho các bé nhạy cảm hoặc lớn tuổi.',
    highlight: 'Kiểm tra sức khỏe trước liệu trình',
    iconBg: 'from-teal-600 to-emerald-600 shadow-teal-600/25',
    delay: 0.14,
  },
  {
    code: '04',
    tag: 'Chống stress tối đa',
    icon: Award,
    title: 'Không gian tách biệt Chó & Mèo',
    description:
      'Phân khu riêng biệt với hệ thống cách âm và lọc khí HEPA giúp giảm tối đa tiếng ồn và mùi lạ, để các bé mèo luôn thư thái như ở nhà.',
    highlight: 'Khu mèo tĩnh âm chuẩn 5 sao',
    iconBg: 'from-cyan-600 to-teal-600 shadow-cyan-600/25',
    delay: 0.28,
  },
];

const CLINICAL_PILLS = [
  'Khử khuẩn UV-C chuẩn phòng khám',
  'Mỹ phẩm hữu cơ độ pH 6.8',
  'Lọc khí HEPA 24/7',
];

function CommitmentCard({ item }: { item: QualityCommitmentItem }) {
  const Icon = item.icon;

  return (
    <FadeInUp delay={item.delay} yOffset={28}>
      <Tilt3DCard maxTilt={6} className="rounded-3xl">
        <article className="group home-card-surface relative flex flex-col rounded-3xl p-6 sm:p-7">
          {/* Top Row: Gradient Icon + Subtle Standard Number */}
          <div className="flex items-start justify-between gap-3">
            <span
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-110 ${item.iconBg}`}
            >
              <Icon className="h-6 w-6" />
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50/90 px-3 py-1 text-[11px] font-bold text-sky-700">
              <span>{item.code}</span>
              <span className="text-sky-300">•</span>
              <span>{item.tag}</span>
            </span>
          </div>

          {/* Title & Description */}
          <h4 className="mt-5 text-lg font-extrabold text-slate-900 transition-colors group-hover:text-sky-700">
            {item.title}
          </h4>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {item.description}
          </p>

          {/* Bottom Verification Pill */}
          <div className="mt-5 border-t border-sky-100 pt-4">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50/90 px-3 py-1.5 text-xs font-bold text-teal-700 ring-1 ring-teal-200/70">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
              <span>{item.highlight}</span>
            </span>
          </div>
        </article>
      </Tilt3DCard>
    </FadeInUp>
  );
}

export function HomeProcessAndTrustSection() {
  return (
    <section
      aria-labelledby="home-process-heading"
      className="bg-cool-mesh-soft relative overflow-x-clip py-16 lg:py-20"
    >
      <FloatingOrb
        delay={0.5}
        duration={10.5}
        yRange={18}
        xRange={14}
        className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl"
      />
      <FloatingOrb
        delay={1.4}
        duration={9}
        yRange={16}
        xRange={12}
        className="absolute -left-24 bottom-20 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-paw-dot-grid pointer-events-none absolute inset-0 opacity-30"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Impressive Cool Gradient Stats Strip */}
        <FadeInUp>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sky-700 via-sky-600 to-teal-600 p-7 shadow-xl shadow-sky-900/15 ring-1 ring-white/25 sm:p-10">
            <Floating3DElement
              delay={0.2}
              duration={6.2}
              yRange={8}
              rotateRange={3}
              className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/20 bg-white/10 backdrop-blur-md"
            >
              <span className="sr-only" />
            </Floating3DElement>
            <Floating3DElement
              delay={1.3}
              duration={5.8}
              yRange={7}
              rotateRange={2.5}
              className="pointer-events-none absolute -bottom-14 left-12 h-32 w-32 rounded-full border border-white/15 bg-white/10 backdrop-blur-md"
            >
              <span className="sr-only" />
            </Floating3DElement>

            <div className="relative z-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STATS_HIGHLIGHTS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md transition-colors hover:bg-white/15"
                >
                  <p className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    <AnimatedCounter to={stat.value} suffix={stat.suffix} />
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-sky-50">
                    {stat.label}
                  </p>
                  <p className="mt-0.5 text-xs text-sky-100/85">{stat.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </FadeInUp>

        {/* 4-Step Transparent Care Process */}
        <FadeInUp className="mx-auto mt-20 max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-white/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 shadow-sm shadow-sky-900/5">
            <ClipboardCheck className="h-3.5 w-3.5 text-teal-600" />
            <span>Quy trình chuẩn 4 bước</span>
          </span>
          <h2
            id="home-process-heading"
            className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Minh bạch từ lúc đón tiếp đến khi bàn giao
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Mỗi lượt chăm sóc tại PawPalace đều tuân thủ quy trình 4 bước khép
            kín giúp thú cưng luôn thoải mái và ba mẹ nắm rõ mọi chi tiết.
          </p>
        </FadeInUp>

        <div className="relative mt-12">
          {/* Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-12 hidden h-0.5 bg-gradient-to-r from-sky-200 via-teal-300 to-sky-200 lg:block"
          />

          <StaggerContainer className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {CARE_PROCESS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.step}>
                  <Tilt3DCard maxTilt={6} className="h-full rounded-3xl">
                    <div className="group home-card-surface relative flex h-full flex-col rounded-3xl p-6">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-110 ${item.gradient}`}
                        >
                          <Icon className="h-6 w-6" />
                        </span>
                        <span className="rounded-xl bg-sky-50 px-3 py-1 text-xs font-extrabold tracking-wider text-sky-700 ring-1 ring-sky-200/80">
                          BƯỚC {item.step}
                        </span>
                      </div>

                      <h3 className="mt-5 text-lg font-extrabold text-slate-900 transition-colors group-hover:text-sky-700">
                        {item.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  </Tilt3DCard>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>

        {/* ASYMMETRIC STAGGERED 2-COLUMN LAYOUT: "Tại sao chọn PawPalace" */}
        <div
          aria-labelledby="why-pawpalace-heading"
          className="mt-24 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12"
        >
          {/* Left Column (Sticky Feature Intro + Clinical Standard Spotlight Card) */}
          <FadeInUp className="lg:sticky lg:top-28 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/90 bg-white/95 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 shadow-sm shadow-sky-900/5">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
              <span>TẠI SAO CHỌN PAWPALACE</span>
            </span>

            <h3
              id="why-pawpalace-heading"
              className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl"
            >
              Cam kết chất lượng{' '}
              <span className="bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
                chuẩn y khoa &amp; tận tâm
              </span>
            </h3>

            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Không chỉ làm đẹp bề ngoài, PawPalace đặt tiêu chuẩn vô khuẩn và
              sức khỏe tinh thần của thú cưng lên hàng đầu. Mọi khu vực vận hành
              đều được giám sát chặt chẽ theo quy chuẩn phòng khám hiện đại.
            </p>

            {/* Clean Clinical Space Spotlight Card */}
            <div className="home-card-surface mt-7 overflow-hidden rounded-3xl p-4">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-sky-50">
                <Image
                  src="https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=900&q=85"
                  alt="Không gian chăm sóc thú cưng sạch khuẩn chuẩn y khoa tại PawPalace"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
                <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-3 py-1 text-[11px] font-extrabold text-sky-800 shadow-sm backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-teal-500" />
                  <span>Không gian vô khuẩn 5 Sao</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {CLINICAL_PILLS.map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/80 px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                    <span>{pill}</span>
                  </span>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-sky-100 pt-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Sẵn sàng đồng hành cùng bé
                  </p>
                  <p className="text-sm font-extrabold text-slate-900">
                    Tư vấn miễn phí theo giống loài
                  </p>
                </div>
                <Link
                  href="/booking?type=spa"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-sky-600/20 transition-all hover:-translate-y-0.5 hover:from-sky-700 hover:to-teal-700"
                >
                  <span>Đặt lịch ngay</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </FadeInUp>

          {/* Right Column: Staggered 2-Column × 2-Row Grid (Col 2 pushed lower via md:mt-12) */}
          <div className="grid gap-6 md:grid-cols-2 lg:col-span-7">
            {/* Staggered Column 1 */}
            <div className="flex flex-col gap-6">
              {LEFT_COLUMN_COMMITMENTS.map((item) => (
                <CommitmentCard key={item.code} item={item} />
              ))}
            </div>

            {/* Staggered Column 2 (Offset downward on tablet/desktop for staircase effect) */}
            <div className="flex flex-col gap-6 md:mt-12">
              {RIGHT_COLUMN_COMMITMENTS.map((item) => (
                <CommitmentCard key={item.code} item={item} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
