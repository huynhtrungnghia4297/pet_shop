'use client';

import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FaFacebookF, FaInstagram } from 'react-icons/fa';

interface SocialItem {
  id: 'zalo' | 'facebook' | 'instagram';
  label: string;
  sublabel: string;
  href: string;
  gradientClass: string;
  ringColorClass: string;
  shadowClass: string;
  bobDelay: number;
  bobDuration: number;
  pulseDelay: number;
  icon: ReactNode;
}

function ZaloIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="h-6 w-6 fill-current"
    >
      <path d="M24 5C12.95 5 4 12.82 4 22.46c0 5.48 2.9 10.36 7.45 13.56-.25 2.02-.97 4.78-2.31 6.53-.28.37.05.9.5.8 3.24-.7 6.84-2.25 8.89-3.65 1.74.47 3.57.72 5.47.72 11.05 0 20-7.82 20-17.46C44 12.82 35.05 5 24 5z" fill="currentColor" fillOpacity="0.18" />
      <text
        x="24"
        y="28.5"
        textAnchor="middle"
        fontSize="14.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="-0.4"
        fill="currentColor"
      >
        Zalo
      </text>
    </svg>
  );
}

const SOCIAL_ITEMS: SocialItem[] = [
  {
    id: 'zalo',
    label: 'Chat Zalo ngay',
    sublabel: 'Tư vấn nhanh 24/7',
    href: 'https://zalo.me/02838886868',
    gradientClass: 'from-[#0068FF] via-sky-500 to-cyan-500',
    ringColorClass: 'border-sky-400/70',
    shadowClass: 'shadow-[0_10px_28px_-6px_rgba(0,104,255,0.5)]',
    bobDelay: 0,
    bobDuration: 3.1,
    pulseDelay: 0,
    icon: <ZaloIcon />,
  },
  {
    id: 'facebook',
    label: 'Fanpage Facebook',
    sublabel: 'Ưu đãi & sự kiện',
    href: 'https://facebook.com',
    gradientClass: 'from-[#1877F2] via-blue-600 to-sky-600',
    ringColorClass: 'border-blue-400/70',
    shadowClass: 'shadow-[0_10px_28px_-6px_rgba(24,119,242,0.48)]',
    bobDelay: 0.65,
    bobDuration: 3.4,
    pulseDelay: 0.9,
    icon: <FaFacebookF className="h-5 w-5" aria-hidden="true" />,
  },
  {
    id: 'instagram',
    label: 'Instagram PawPalace',
    sublabel: 'Album các bé cưng',
    href: 'https://instagram.com',
    gradientClass: 'from-cyan-500 via-sky-600 to-indigo-600',
    ringColorClass: 'border-teal-400/70',
    shadowClass: 'shadow-[0_10px_28px_-6px_rgba(14,116,144,0.46)]',
    bobDelay: 1.3,
    bobDuration: 3.7,
    pulseDelay: 1.8,
    icon: <FaInstagram className="h-5 w-5" aria-hidden="true" />,
  },
];

export function FloatingSocialButtons() {
  const prefersReducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <aside
      aria-label="Kênh kết nối mạng xã hội PawPalace"
      className="fixed bottom-5 right-4 z-50 flex flex-col items-end gap-3.5 sm:bottom-6 sm:right-6"
    >
      {SOCIAL_ITEMS.map((item) => {
        const isHovered = hoveredId === item.id;

        return (
          <motion.div
            key={item.id}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, -6, 0],
                  }
            }
            transition={{
              duration: item.bobDuration,
              delay: item.bobDelay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="relative flex items-center"
          >
            {/* Slide-out Label Tooltip from the Left */}
            <AnimatePresence>
              {isHovered && (
                <motion.div
                  initial={{ opacity: 0, x: 14, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 10, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                  className="pointer-events-none absolute right-[calc(100%+12px)] whitespace-nowrap rounded-2xl border border-sky-200/90 bg-white/95 px-3.5 py-2 shadow-xl shadow-sky-900/10 backdrop-blur-md"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-teal-500" />
                    <span className="text-xs font-bold text-slate-900">
                      {item.label}
                    </span>
                  </div>
                  <p className="mt-0.5 pl-4 text-[11px] font-medium text-sky-700">
                    {item.sublabel}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pulse / Ripple Halo Rings */}
            {!prefersReducedMotion && (
              <>
                <motion.span
                  aria-hidden="true"
                  animate={{
                    scale: [1, 1.52],
                    opacity: [0.55, 0],
                  }}
                  transition={{
                    duration: 2.6,
                    delay: item.pulseDelay,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  className={`pointer-events-none absolute inset-0 rounded-full border-2 ${item.ringColorClass}`}
                />
                <motion.span
                  aria-hidden="true"
                  animate={{
                    scale: [1, 1.32],
                    opacity: [0.35, 0],
                  }}
                  transition={{
                    duration: 2.6,
                    delay: item.pulseDelay + 0.55,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                  className={`pointer-events-none absolute inset-0 rounded-full border ${item.ringColorClass}`}
                />
              </>
            )}

            {/* Main Circular Interactive Button */}
            <motion.a
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.label}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              whileHover={{ scale: 1.15, rotate: 5 }}
              whileTap={{ scale: 0.94, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
              className={`relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-white ring-2 ring-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 sm:h-[52px] sm:w-[52px] ${item.gradientClass} ${item.shadowClass}`}
            >
              {item.icon}
            </motion.a>
          </motion.div>
        );
      })}
    </aside>
  );
}
