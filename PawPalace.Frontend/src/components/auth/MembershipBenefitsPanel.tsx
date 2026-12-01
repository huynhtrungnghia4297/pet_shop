'use client';

import {
  Award,
  CheckCircle2,
  Crown,
  Gem,
  Gift,
  Sparkles,
} from 'lucide-react';
import {
  Floating3DElement,
  Tilt3DCard,
} from '@/components/motion/MotionPrimitives';

const TIERS = [
  {
    name: 'Silver',
    range: '0 – 499 điểm',
    discount: 'Giảm 5%',
    icon: Award,
    iconGlow: 'bg-white/20 text-slate-50 ring-1 ring-white/30',
    cardClass:
      'bg-white/15 border-white/25 hover:bg-white/25 hover:border-white/40',
  },
  {
    name: 'Gold',
    range: '500 – 1.499 điểm',
    discount: 'Giảm 10%',
    icon: Crown,
    iconGlow:
      'bg-cyan-300/25 text-cyan-50 ring-1 ring-cyan-200/45 shadow-[0_0_16px_rgba(103,232,249,0.35)]',
    cardClass:
      'bg-white/15 border-cyan-200/35 hover:bg-white/25 hover:border-cyan-200/55',
  },
  {
    name: 'Diamond',
    range: 'Từ 1.500 điểm',
    discount: 'Giảm 15%',
    icon: Gem,
    iconGlow:
      'bg-indigo-300/30 text-indigo-50 ring-1 ring-indigo-200/50 shadow-[0_0_18px_rgba(165,180,252,0.45)]',
    cardClass:
      'bg-white/15 border-indigo-200/40 hover:bg-white/25 hover:border-indigo-200/60 shadow-[0_10px_28px_-8px_rgba(79,70,229,0.4)]',
  },
];

const PERKS = [
  'Tặng ngay 100 điểm thưởng chào mừng khi tạo tài khoản mới.',
  'Tích điểm tự động cho mọi lần đặt lịch Spa, Khách sạn 24/7 và mua sắm tại cửa hàng.',
  'Giảm giá trực tiếp từ 5% đến 15% theo hạng thẻ Silver → Gold → Diamond.',
  'Ưu tiên giữ khung giờ Spa cuối tuần và quà tặng sinh nhật dành riêng cho bé.',
];

export function MembershipBenefitsPanel() {
  return (
    <Tilt3DCard
      maxTilt={5}
      glareColor="rgba(255, 255, 255, 0.34)"
      className="h-full rounded-3xl"
    >
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-teal-600 via-emerald-600 to-indigo-700 p-8 text-white shadow-[0_28px_70px_-15px_rgba(13,148,136,0.34)] ring-1 ring-white/25 sm:p-10">
        {/* Floating Frosted Glass Geometric Orbs Inside Card */}
        <Floating3DElement
          delay={0.2}
          duration={6.2}
          yRange={8}
          rotateRange={3}
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full border border-white/20 bg-white/10 backdrop-blur-md"
        >
          <span className="sr-only" />
        </Floating3DElement>
        <Floating3DElement
          delay={1.3}
          duration={5.6}
          yRange={7}
          rotateRange={2.5}
          className="pointer-events-none absolute -bottom-14 -left-10 h-36 w-36 rounded-full border border-white/15 bg-white/10 backdrop-blur-md"
        >
          <span className="sr-only" />
        </Floating3DElement>
        <Floating3DElement
          delay={0.8}
          duration={6.8}
          yRange={5}
          rotateRange={4}
          className="pointer-events-none absolute right-10 top-1/2 hidden h-14 w-14 rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md sm:block"
        >
          <span className="sr-only" />
        </Floating3DElement>

        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-bold tracking-wide text-teal-50 backdrop-blur-md">
            <Crown className="h-3.5 w-3.5" />
            <span>PawPalace Member Club</span>
          </span>

          <h2 className="mt-5 text-2xl font-extrabold leading-tight sm:text-3xl">
            Đặc quyền hội viên dành riêng cho ba mẹ yêu thú cưng
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-teal-50/90">
            Mỗi buổi Spa thư giãn, kỳ nghỉ Khách sạn 24/7 hay đơn hàng dinh
            dưỡng đều tích lũy điểm thưởng giúp nâng hạng thẻ và tiết kiệm dài
            lâu.
          </p>

          {/* 3D Glass Tier Badges (Silver / Gold / Diamond) */}
          <div className="mt-7 grid grid-cols-3 gap-2.5">
            {TIERS.map((tier) => {
              const Icon = tier.icon;
              return (
                <div
                  key={tier.name}
                  className={`rounded-2xl border p-3 text-center backdrop-blur-md transition-all duration-300 hover:-translate-y-1 ${tier.cardClass}`}
                >
                  <span
                    className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl ${tier.iconGlow}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="mt-2 text-sm font-extrabold">{tier.name}</p>
                  <p className="mt-0.5 text-xs font-bold text-teal-100">
                    {tier.discount}
                  </p>
                  <p className="mt-0.5 text-[10px] text-white/80">
                    {tier.range}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Perks List */}
          <ul className="mt-7 space-y-3">
            {PERKS.map((perk) => (
              <li
                key={perk}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-teal-50"
              >
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-300" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Luminous Glass Highlight Card */}
        <div className="relative z-10 mt-8 flex items-center gap-3.5 rounded-2xl border border-white/25 bg-white/[0.12] p-4 shadow-inner backdrop-blur-md">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/20 text-white shadow-sm">
            <Gift className="h-5 w-5" />
          </span>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ưu đãi thành viên mới</span>
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-white/95">
              Đăng ký miễn phí hôm nay — nhận ngay <strong>+100 điểm</strong> và
              giảm ngay <strong>5%</strong> cho đơn đầu tiên.
            </p>
          </div>
        </div>
      </div>
    </Tilt3DCard>
  );
}
