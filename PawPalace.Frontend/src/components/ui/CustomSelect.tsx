'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CustomSelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: readonly CustomSelectOption<T>[];
  ariaLabel?: string;
  size?: 'sm' | 'md';
  align?: 'left' | 'right';
  icon?: ReactNode;
  className?: string;
  menuClassName?: string;
}

export function CustomSelect<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  size = 'md',
  align = 'left',
  icon,
  className,
  menuClassName,
}: CustomSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();

  const selectedOption =
    options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerOutside);
    document.addEventListener('touchstart', handlePointerOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerOutside);
      document.removeEventListener('touchstart', handlePointerOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (nextValue: T) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      const currentIdx = options.findIndex((opt) => opt.value === value);
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const nextIdx = (currentIdx + delta + options.length) % options.length;
      onChange(options[nextIdx].value);
    }
  };

  const isSmall = size === 'sm';

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'flex w-full items-center justify-between gap-2 bg-white/90 text-left backdrop-blur-md transition-all duration-200 focus:outline-none',
          isSmall
            ? 'rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700'
            : 'rounded-2xl px-4 py-2.5 text-sm font-medium text-slate-700',
          isOpen
            ? 'border border-teal-500 text-teal-800 ring-4 ring-teal-500/10'
            : 'border border-teal-500/20 hover:border-teal-400/60 hover:bg-white focus-visible:border-teal-500 focus-visible:ring-4 focus-visible:ring-teal-500/10'
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && (
            <span className="shrink-0 text-teal-600/80" aria-hidden="true">
              {icon}
            </span>
          )}
          <span className="truncate">{selectedOption?.label}</span>
        </span>

        <ChevronDown
          aria-hidden="true"
          className={cn(
            'shrink-0 text-teal-600/80 transition-transform duration-200',
            isSmall ? 'h-3.5 w-3.5' : 'h-4 w-4',
            isOpen && 'rotate-180 text-teal-700'
          )}
        />
      </button>

      {/* Floating Frosted Glass Menu Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={cn(
              'absolute top-[calc(100%+8px)] z-50 min-w-full overflow-hidden rounded-2xl border border-teal-500/15 bg-white/95 p-1.5 shadow-[0_20px_50px_-12px_rgba(13,148,136,0.18)] ring-1 ring-white/80 backdrop-blur-xl',
              align === 'right' ? 'right-0' : 'left-0',
              menuClassName
            )}
          >
            <div className="max-h-64 space-y-0.5 overflow-y-auto">
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl text-left transition-colors duration-150',
                      isSmall
                        ? 'px-3 py-2 text-xs'
                        : 'px-3.5 py-2.5 text-sm',
                      isSelected
                        ? 'bg-gradient-to-r from-teal-50 to-emerald-50/90 font-semibold text-teal-700'
                        : 'font-medium text-slate-700 hover:bg-teal-50/80 hover:text-teal-800'
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className={cn(
                          'shrink-0 text-teal-600',
                          isSmall ? 'h-3.5 w-3.5' : 'h-4 w-4'
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
