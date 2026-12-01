'use client';

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'framer-motion';
import { cn } from '@/lib/utils';

interface FadeInUpProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  yOffset?: number;
  scaleFrom?: number;
}

export function FadeInUp({
  children,
  delay = 0,
  duration = 0.55,
  yOffset = 24,
  scaleFrom = 0.97,
  className,
  ...rest
}: FadeInUpProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, scale: scaleFrom }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface StaggerContainerProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  staggerDelay = 0.08,
  className,
  ...rest
}: StaggerContainerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
}

export function StaggerItem({
  children,
  className,
  ...rest
}: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.96 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface ScaleOnHoverProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  liftY?: number;
}

export function ScaleOnHover({
  children,
  liftY = -5,
  className,
  ...rest
}: ScaleOnHoverProps) {
  return (
    <motion.div
      whileHover={{ y: liftY, scale: 1.015 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  glareColor?: string;
  scaleOnHover?: number;
}

export function Tilt3DCard({
  children,
  className,
  maxTilt = 8,
  glare = true,
  glareColor = 'rgba(224, 242, 254, 0.52)',
  scaleOnHover = 1.015,
}: Tilt3DCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [tiltEnabled, setTiltEnabled] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 22, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 22, mass: 0.6 });

  const rotateX = useTransform(smoothY, [-0.5, 0.5], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-maxTilt, maxTilt]);

  const glareX = useTransform(smoothX, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(smoothY, [-0.5, 0.5], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(320px circle at ${glareX}% ${glareY}%, ${glareColor}, rgba(255, 255, 255, 0.14) 40%, transparent 75%)`;

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion) {
      setTiltEnabled(false);
      return;
    }
    const media = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncCapability = () => setTiltEnabled(media.matches);
    syncCapability();
    media.addEventListener('change', syncCapability);
    return () => media.removeEventListener('change', syncCapability);
  }, [prefersReducedMotion]);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!tiltEnabled) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(x);
    pointerY.set(y);
  };

  const handleMouseEnter = () => {
    if (!tiltEnabled) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div style={{ perspective: '1100px' }} className={cn('relative', className)}>
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        style={
          tiltEnabled
            ? {
                rotateX,
                rotateY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        whileHover={tiltEnabled ? { y: -5, scale: scaleOnHover } : undefined}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="relative h-full w-full rounded-[inherit] will-change-transform"
      >
        {children}

        {glare && tiltEnabled && (
          <motion.div
            aria-hidden="true"
            style={{ background: glareBackground }}
            animate={{ opacity: isHovered ? 1 : 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] mix-blend-soft-light"
          />
        )}
      </motion.div>
    </div>
  );
}

interface Floating3DElementProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  yRange?: number;
  xRange?: number;
  rotateRange?: number;
}

export function Floating3DElement({
  children,
  className,
  delay = 0,
  duration = 4.8,
  yRange = 6,
  xRange = 0,
  rotateRange = 1.5,
}: Floating3DElementProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      animate={{
        y: [-yRange, yRange, -yRange],
        x: xRange ? [-xRange, xRange, -xRange] : 0,
        rotate: [-rotateRange, rotateRange, -rotateRange],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={cn('will-change-transform', className)}
    >
      {children}
    </motion.div>
  );
}

interface FloatingOrbProps {
  className?: string;
  delay?: number;
  duration?: number;
  yRange?: number;
  xRange?: number;
  scaleRange?: [number, number];
}

export function FloatingOrb({
  className,
  delay = 0,
  duration = 8,
  yRange = 16,
  xRange = 12,
  scaleRange = [1, 1.06],
}: FloatingOrbProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div aria-hidden="true" className={cn('pointer-events-none', className)} />;
  }

  return (
    <motion.div
      aria-hidden="true"
      animate={{
        y: [-yRange, yRange, -yRange],
        x: [-xRange, xRange, -xRange],
        scale: [scaleRange[0], scaleRange[1], scaleRange[0]],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={cn('pointer-events-none will-change-transform', className)}
    />
  );
}

interface AnimatedCounterProps {
  to: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

function formatCounterValue(value: number, decimals: number): string {
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  return new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function AnimatedCounter({
  to,
  from = 0,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1.35,
  className,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<string>(() =>
    formatCounterValue(to, decimals)
  );

  useEffect(() => {
    if (!isInView || prefersReducedMotion) {
      setDisplayValue(formatCounterValue(to, decimals));
      return;
    }

    const controls = animate(from, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayValue(formatCounterValue(latest, decimals));
      },
    });

    return () => controls.stop();
  }, [isInView, prefersReducedMotion, from, to, decimals, duration]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
}

interface ShimmerTextProps {
  children: ReactNode;
  className?: string;
}

export function ShimmerText({ children, className }: ShimmerTextProps) {
  return (
    <span
      className={cn(
        'animate-shimmer-text inline-block bg-gradient-to-r from-sky-600 via-teal-500 via-50% to-cyan-600 bg-[length:220%_auto] bg-clip-text text-transparent',
        className
      )}
    >
      {children}
    </span>
  );
}
