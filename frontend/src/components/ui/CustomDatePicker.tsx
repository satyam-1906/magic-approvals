import { useEffect, useRef, useState } from 'react';
import { CalendarBlank, CaretLeft, CaretRight, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { CustomSelect } from './CustomSelect';

interface CustomDatePickerProps {
  id?: string;
  value: string;
  onChange: (formattedDate: string) => void;
  placeholder?: string;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatDisplayDate(d: Date): string {
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function tryParseDate(str: string): Date | null {
  if (!str) return null;
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function CustomDatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select event date',
}: CustomDatePickerProps) {
  const [open, setOpen] = useState(false);
  const initial = tryParseDate(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-custom-select-menu="true"]')) {
        return;
      }
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const selectedDate = tryParseDate(value);
  const today = new Date();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (day: number) => {
    const picked = new Date(viewYear, viewMonth, day);
    onChange(formatDisplayDate(picked));
    setOpen(false);
  };

  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-left text-sm transition-colors hover:border-[var(--brand)] focus:border-[var(--brand)] focus:outline-none"
      >
        <span className={value ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'}>
          {value || placeholder}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {value && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="rounded p-0.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
            >
              <X size={13} />
            </span>
          )}
          <CalendarBlank size={16} className="text-[var(--brand)]" />
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'top left' }}
            className="liquid-glass-strong absolute left-0 top-12 z-50 w-72 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 shadow-xl"
          >
          <div className="flex items-center justify-between pb-2.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--brand)]"
            >
              <CaretLeft size={14} weight="bold" />
            </button>
            <div className="flex items-center gap-1.5">
              <div className="w-[108px]">
                <CustomSelect
                  ariaLabel="Select month"
                  value={String(viewMonth)}
                  onChange={(val) => setViewMonth(Number(val))}
                  triggerClassName="h-7 rounded-md px-2 text-xs font-semibold"
                  menuMinWidth={132}
                  options={MONTHS.map((m, idx) => ({
                    value: String(idx),
                    label: m,
                  }))}
                />
              </div>
              <div className="w-[74px]">
                <CustomSelect
                  ariaLabel="Select year"
                  value={String(viewYear)}
                  align="right"
                  onChange={(val) => setViewYear(Number(val))}
                  triggerClassName="h-7 rounded-md px-2 text-xs font-semibold"
                  menuMinWidth={96}
                  options={Array.from(
                    { length: today.getFullYear() + 5 - 1920 + 1 },
                    (_, i) => today.getFullYear() + 5 - i
                  ).map((yr) => ({
                    value: String(yr),
                    label: String(yr),
                  }))}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--brand)]"
            >
              <CaretRight size={14} weight="bold" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 pb-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="text-[10px] font-semibold text-[var(--ink-muted)]">
                {wd}
              </span>
            ))}
          </div>

          <motion.div
            key={`${viewYear}-${viewMonth}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-7 gap-1"
          >
            {cells.map((day, idx) => {
              if (day === null) {
                return <span key={`empty-${idx}`} className="h-8" />;
              }
              const isSelected =
                selectedDate !== null &&
                selectedDate.getFullYear() === viewYear &&
                selectedDate.getMonth() === viewMonth &&
                selectedDate.getDate() === day;
              const isToday =
                today.getFullYear() === viewYear &&
                today.getMonth() === viewMonth &&
                today.getDate() === day;

              return (
                <motion.button
                  key={day}
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => selectDay(day)}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[var(--brand)] text-white font-semibold'
                      : isToday
                        ? 'bg-[var(--brand-soft)] text-[var(--brand)] font-semibold'
                        : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {day}
                </motion.button>
              );
            })}
          </motion.div>

          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                onChange(formatDisplayDate(now));
                setOpen(false);
              }}
              className="text-xs font-semibold text-[var(--brand)] hover:underline"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Clear
            </button>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
