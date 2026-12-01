'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  durationMs: number;
}

interface ToastContextValue {
  show: (
    variant: ToastVariant,
    message: string,
    options?: { title?: string; durationMs?: number }
  ) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const TOAST_STYLES: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2;
    defaultTitle: string;
    borderClass: string;
    iconBgClass: string;
    titleClass: string;
    barClass: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    defaultTitle: 'Thành công',
    borderClass: 'border-teal-500/35 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.24)]',
    iconBgClass: 'from-teal-500 to-emerald-600 shadow-teal-500/30',
    titleClass: 'text-teal-800',
    barClass: 'from-teal-500 to-emerald-500',
  },
  error: {
    icon: AlertCircle,
    defaultTitle: 'Không thể thực hiện',
    borderClass: 'border-rose-400/40 shadow-[0_20px_50px_-12px_rgba(244,63,94,0.22)]',
    iconBgClass: 'from-rose-500 to-pink-600 shadow-rose-500/30',
    titleClass: 'text-rose-800',
    barClass: 'from-rose-500 to-pink-500',
  },
  warning: {
    icon: AlertTriangle,
    defaultTitle: 'Lưu ý',
    borderClass: 'border-amber-400/45 shadow-[0_20px_50px_-12px_rgba(245,158,11,0.2)]',
    iconBgClass: 'from-amber-500 to-orange-500 shadow-amber-500/30',
    titleClass: 'text-amber-800',
    barClass: 'from-amber-500 to-orange-500',
  },
  info: {
    icon: Info,
    defaultTitle: 'Thông báo',
    borderClass: 'border-sky-400/40 shadow-[0_20px_50px_-12px_rgba(2,132,199,0.2)]',
    iconBgClass: 'from-sky-500 to-cyan-600 shadow-sky-500/30',
    titleClass: 'text-sky-800',
    barClass: 'from-sky-500 to-cyan-500',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (
      variant: ToastVariant,
      message: string,
      options?: { title?: string; durationMs?: number }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = options?.durationMs ?? (variant === 'error' ? 5200 : 4000);

      setToasts((prev) => {
        const next = [
          ...prev,
          { id, variant, title: options?.title, message, durationMs },
        ];
        return next.slice(-4);
      });

      if (typeof window !== 'undefined') {
        const timer = window.setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
    },
    [dismiss]
  );

  const success = useCallback(
    (message: string, title?: string) => show('success', message, { title }),
    [show]
  );
  const error = useCallback(
    (message: string, title?: string) => show('error', message, { title }),
    [show]
  );
  const warning = useCallback(
    (message: string, title?: string) => show('warning', message, { title }),
    [show]
  );
  const info = useCallback(
    (message: string, title?: string) => show('info', message, { title }),
    [show]
  );

  const value = useMemo<ToastContextValue>(
    () => ({ show, success, error, warning, info, dismiss }),
    [show, success, error, warning, info, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Global Cool & Fresh Glassmorphism Toast Viewport */}
      <div
        aria-live="polite"
        aria-label="Thông báo hệ thống PawPalace"
        className="pointer-events-none fixed right-4 top-20 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 sm:right-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => {
            const style = TOAST_STYLES[toast.variant];
            const Icon = style.icon;

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, x: 48, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 36, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                role={toast.variant === 'error' ? 'alert' : 'status'}
                className={cn(
                  'pointer-events-auto relative overflow-hidden rounded-2xl border bg-white/95 ring-1 ring-white/90 backdrop-blur-xl',
                  style.borderClass
                )}
              >
                <div className="flex items-start gap-3 p-4">
                  <span
                    className={cn(
                      'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md',
                      style.iconBgClass
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'text-xs font-extrabold uppercase tracking-wider',
                        style.titleClass
                      )}
                    >
                      {toast.title || style.defaultTitle}
                    </p>
                    <p className="mt-0.5 text-sm font-medium leading-snug text-slate-700">
                      {toast.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismiss(toast.id)}
                    aria-label="Đóng thông báo"
                    className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Animated Countdown Progress Bar */}
                <div className="h-1 w-full bg-slate-100/80">
                  <motion.div
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{
                      duration: toast.durationMs / 1000,
                      ease: 'linear',
                    }}
                    style={{ transformOrigin: 'left center' }}
                    className={cn(
                      'h-full w-full bg-gradient-to-r',
                      style.barClass
                    )}
                  />
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
