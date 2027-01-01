import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  formatDayMonthYear,
  getDayOfDateKey,
  getDaysInYearMonth,
  getFirstWeekdayOfMonth,
  getMonthOfDateKey,
  getTodayDateKey,
  getYearOfDateKey,
  isDateWithinBounds,
  isValidDateKey,
  parseFlexibleDateInput,
  shiftDateKey,
} from '../../utils/dates';

export interface DatePickerProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: string; // Local YYYY-MM-DD or ''
  onChange: (value: string) => void;
  min?: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  /** Optional hint to open year-picker view faster for distant dates such as birthdays */
  defaultView?: 'days' | 'years';
  className?: string;
}

const MONTH_NAMES = [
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
] as const;

const WEEKDAY_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

function makeDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Custom, theme-aware, offline-ready React DatePicker component.
 * Replaces every native browser `<input type="date">` across Salah Journal.
 * - Matches Matcha, Baby Pink, Baby Blue, and Coffee themes seamlessly.
 * - Displays dates in readable format (e.g., "31 July 1997") while storing strict YYYY-MM-DD.
 * - Supports manual typing ("31 July 1997", "1997-07-31", "31/07/1997") with validation.
 * - Provides month/year dropdowns AND a direct year grid for rapid decade jumping (e.g. birthdays).
 * - Full keyboard navigation (Arrow keys, PageUp/PageDown, Home/End, Enter, Escape).
 */
export const DatePicker: React.FC<DatePickerProps> = ({
  id,
  label,
  ariaLabel,
  value,
  onChange,
  min,
  max,
  placeholder = 'e.g. 31 July 1997',
  required = false,
  disabled = false,
  clearable = false,
  defaultView = 'days',
  className = '',
}) => {
  const autoId = useId();
  const inputId = id ?? `dp-${autoId}`;
  const dialogId = `${inputId}-calendar`;
  const todayKey = getTodayDateKey();

  const effectiveMinYear = useMemo(() => {
    if (min && isValidDateKey(min)) return getYearOfDateKey(min);
    return 1920;
  }, [min]);

  const effectiveMaxYear = useMemo(() => {
    if (max && isValidDateKey(max)) return getYearOfDateKey(max);
    return getYearOfDateKey(todayKey) + 50;
  }, [max, todayKey]);

  const initialAnchorKey = useMemo(() => {
    if (value && isValidDateKey(value)) return value;
    if (isDateWithinBounds(todayKey, min, max)) return todayKey;
    if (max && isValidDateKey(max) && todayKey > max) return max;
    if (min && isValidDateKey(min) && todayKey < min) return min;
    return todayKey;
  }, [value, todayKey, min, max]);

  const [open, setOpen] = useState(false);
  const [panelView, setPanelView] = useState<'days' | 'years'>(defaultView);
  const [viewYear, setViewYear] = useState(() => getYearOfDateKey(initialAnchorKey));
  const [viewMonth, setViewMonth] = useState(() => getMonthOfDateKey(initialAnchorKey));
  const [yearGridStart, setYearGridStart] = useState(
    () => Math.floor(getYearOfDateKey(initialAnchorKey) / 12) * 12
  );
  const [focusedDateKey, setFocusedDateKey] = useState<string>(initialAnchorKey);

  // Text input display synced with external value when parent updates it
  const [inputText, setInputText] = useState(() =>
    value && isValidDateKey(value) ? formatDayMonthYear(value) : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [popoverCoords, setPopoverCoords] = useState<{
    top: number;
    left: number;
    isMobileSheet: boolean;
  }>({ top: 0, left: 0, isMobileSheet: false });

  // Keep visible text synchronized when parent updates `value` externally
  const prevExternalValueRef = useRef(value);
  useEffect(() => {
    if (value !== prevExternalValueRef.current) {
      prevExternalValueRef.current = value;
      setInputText(value && isValidDateKey(value) ? formatDayMonthYear(value) : '');
      setValidationError(null);
    }
  }, [value]);

  // Compute smart viewport-clamped position on desktop/iPad, or modal sheet on compact screens
  const updatePopoverPosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const isNarrow = window.innerWidth < 640;
    if (isNarrow) {
      setPopoverCoords({ top: 0, left: 0, isMobileSheet: true });
      return;
    }
    const anchor = containerRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popWidth = 332;
    const popHeight = 395;
    const margin = 12;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - margin) {
      left = Math.max(margin, window.innerWidth - popWidth - margin);
    }
    if (left < margin) left = margin;

    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popHeight + margin || spaceBelow >= rect.top
        ? Math.min(window.innerHeight - popHeight - margin, rect.bottom + 6)
        : Math.max(margin, rect.top - popHeight - 6);

    setPopoverCoords({ top: Math.max(margin, top), left, isMobileSheet: false });
  }, []);

  const openCalendar = useCallback(() => {
    if (disabled) return;
    const anchor =
      value && isValidDateKey(value)
        ? value
        : isDateWithinBounds(todayKey, min, max)
          ? todayKey
          : initialAnchorKey;
    const y = getYearOfDateKey(anchor);
    const m = getMonthOfDateKey(anchor);
    setViewYear(y);
    setViewMonth(m);
    setYearGridStart(Math.floor(y / 12) * 12);
    setFocusedDateKey(anchor);
    setPanelView(defaultView);
    updatePopoverPosition();
    setOpen(true);
  }, [disabled, value, todayKey, min, max, initialAnchorKey, defaultView, updatePopoverPosition]);

  const closeCalendar = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, []);

  // Reposition on scroll/resize while open; close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    updatePopoverPosition();

    const onResizeOrScroll = () => updatePopoverPosition();
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (containerRef.current?.contains(target)) return;
      closeCalendar(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCalendar(true);
      }
    };

    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, updatePopoverPosition, closeCalendar]);

  const commitDateKey = useCallback(
    (dateKey: string, closeAfter = true) => {
      if (!isDateWithinBounds(dateKey, min, max)) {
        const rangeHint =
          min && max
            ? `between ${formatDayMonthYear(min)} and ${formatDayMonthYear(max)}`
            : min
              ? `on or after ${formatDayMonthYear(min)}`
              : max
                ? `on or before ${formatDayMonthYear(max)}`
                : 'within the allowed range';
        setValidationError(`Please choose a date ${rangeHint}.`);
        return;
      }
      setValidationError(null);
      setInputText(formatDayMonthYear(dateKey));
      setViewYear(getYearOfDateKey(dateKey));
      setViewMonth(getMonthOfDateKey(dateKey));
      setFocusedDateKey(dateKey);
      prevExternalValueRef.current = dateKey;
      onChange(dateKey);
      if (closeAfter) {
        closeCalendar(true);
      }
    },
    [min, max, onChange, closeCalendar]
  );

  // Manual text input handler (supports ISO "1997-07-31", "31 July 1997", "31/07/1997", etc.)
  const handleManualInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setInputText(raw);

    if (!raw.trim()) {
      setValidationError(null);
      return;
    }

    const parsed = parseFlexibleDateInput(raw);
    if (parsed) {
      if (isDateWithinBounds(parsed, min, max)) {
        setValidationError(null);
        setViewYear(getYearOfDateKey(parsed));
        setViewMonth(getMonthOfDateKey(parsed));
        setFocusedDateKey(parsed);
        prevExternalValueRef.current = parsed;
        onChange(parsed);
      } else {
        const rangeHint =
          min && max
            ? `between ${formatDayMonthYear(min)} and ${formatDayMonthYear(max)}`
            : min
              ? `on or after ${formatDayMonthYear(min)}`
              : max
                ? `on or before ${formatDayMonthYear(max)}`
                : 'within allowed range';
        setValidationError(`Date must be ${rangeHint}.`);
      }
    }
  };

  const handleManualInputBlur = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      if (!required) {
        setValidationError(null);
        prevExternalValueRef.current = '';
        if (value !== '') onChange('');
      } else if (value && isValidDateKey(value)) {
        setInputText(formatDayMonthYear(value));
        setValidationError(null);
      }
      return;
    }

    const parsed = parseFlexibleDateInput(trimmed);
    if (!parsed) {
      setValidationError('Enter a valid date (e.g. 31 July 1997 or 1997-07-31).');
      return;
    }
    if (!isDateWithinBounds(parsed, min, max)) {
      const rangeHint =
        min && max
          ? `between ${formatDayMonthYear(min)} and ${formatDayMonthYear(max)}`
          : min
            ? `on or after ${formatDayMonthYear(min)}`
            : max
              ? `on or before ${formatDayMonthYear(max)}`
              : 'within range';
      setValidationError(`Date must be ${rangeHint}.`);
      return;
    }

    setValidationError(null);
    setInputText(formatDayMonthYear(parsed));
    prevExternalValueRef.current = parsed;
    if (parsed !== value) {
      onChange(parsed);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && !open) {
      e.preventDefault();
      openCalendar();
    } else if (e.key === 'Enter') {
      const parsed = parseFlexibleDateInput(inputText);
      if (parsed && isDateWithinBounds(parsed, min, max)) {
        e.preventDefault();
        commitDateKey(parsed, true);
      } else if (!open && !inputText.trim()) {
        e.preventDefault();
        openCalendar();
      }
    }
  };

  // Month navigation helpers
  const shiftViewMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    if (y < effectiveMinYear || y > effectiveMaxYear) return;
    setViewYear(y);
    setViewMonth(m);
    const maxDay = getDaysInYearMonth(y, m);
    const targetDay = Math.min(getDayOfDateKey(focusedDateKey) || 1, maxDay);
    setFocusedDateKey(makeDateKey(y, m, targetDay));
  };

  const canGoPrevMonth = useMemo(() => {
    const prevY = viewMonth === 1 ? viewYear - 1 : viewYear;
    const prevM = viewMonth === 1 ? 12 : viewMonth - 1;
    if (prevY < effectiveMinYear) return false;
    if (min && isValidDateKey(min)) {
      const lastDayPrev = makeDateKey(prevY, prevM, getDaysInYearMonth(prevY, prevM));
      return lastDayPrev >= min;
    }
    return true;
  }, [viewYear, viewMonth, effectiveMinYear, min]);

  const canGoNextMonth = useMemo(() => {
    const nextY = viewMonth === 12 ? viewYear + 1 : viewYear;
    const nextM = viewMonth === 12 ? 1 : viewMonth + 1;
    if (nextY > effectiveMaxYear) return false;
    if (max && isValidDateKey(max)) {
      const firstDayNext = makeDateKey(nextY, nextM, 1);
      return firstDayNext <= max;
    }
    return true;
  }, [viewYear, viewMonth, effectiveMaxYear, max]);

  // Keyboard navigation inside the days grid
  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let nextKey: string | null = null;
    if (e.key === 'ArrowLeft') nextKey = shiftDateKey(focusedDateKey, -1);
    else if (e.key === 'ArrowRight') nextKey = shiftDateKey(focusedDateKey, 1);
    else if (e.key === 'ArrowUp') nextKey = shiftDateKey(focusedDateKey, -7);
    else if (e.key === 'ArrowDown') nextKey = shiftDateKey(focusedDateKey, 7);
    else if (e.key === 'Home') {
      const d = new Date(
        getYearOfDateKey(focusedDateKey),
        getMonthOfDateKey(focusedDateKey) - 1,
        getDayOfDateKey(focusedDateKey)
      );
      nextKey = shiftDateKey(focusedDateKey, -d.getDay());
    } else if (e.key === 'End') {
      const d = new Date(
        getYearOfDateKey(focusedDateKey),
        getMonthOfDateKey(focusedDateKey) - 1,
        getDayOfDateKey(focusedDateKey)
      );
      nextKey = shiftDateKey(focusedDateKey, 6 - d.getDay());
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      shiftViewMonth(-1);
      return;
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      shiftViewMonth(1);
      return;
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isDateWithinBounds(focusedDateKey, min, max)) {
        commitDateKey(focusedDateKey, true);
      }
      return;
    } else {
      return;
    }

    if (nextKey) {
      e.preventDefault();
      const ny = getYearOfDateKey(nextKey);
      const nm = getMonthOfDateKey(nextKey);
      if (ny >= effectiveMinYear && ny <= effectiveMaxYear) {
        setViewYear(ny);
        setViewMonth(nm);
        setFocusedDateKey(nextKey);
        window.setTimeout(() => {
          const btn = popoverRef.current?.querySelector<HTMLButtonElement>(
            `button[data-date="${nextKey}"]`
          );
          btn?.focus();
        }, 0);
      }
    }
  };

  // Years list for direct dropdown (descending if max <= today, ascending otherwise)
  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = effectiveMaxYear; y >= effectiveMinYear; y--) {
      arr.push(y);
    }
    return arr;
  }, [effectiveMinYear, effectiveMaxYear]);

  // Calendar grid cells for (viewYear, viewMonth)
  const calendarCells = useMemo(() => {
    const firstWeekday = getFirstWeekdayOfMonth(viewYear, viewMonth);
    const totalDays = getDaysInYearMonth(viewYear, viewMonth);
    const cells: Array<{ dateKey: string | null; dayNumber: number | null }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ dateKey: null, dayNumber: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      cells.push({ dateKey: makeDateKey(viewYear, viewMonth, d), dayNumber: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const yearGridCells = useMemo(() => {
    const list: number[] = [];
    for (let i = 0; i < 12; i++) {
      list.push(yearGridStart + i);
    }
    return list;
  }, [yearGridStart]);

  const canSelectToday = isDateWithinBounds(todayKey, min, max);

  const calendarContent = (
    <div
      ref={popoverRef}
      id={dialogId}
      role="dialog"
      aria-modal={popoverCoords.isMobileSheet ? 'true' : undefined}
      aria-label={label ? `${label} calendar` : 'Choose date'}
      style={
        popoverCoords.isMobileSheet
          ? undefined
          : {
              position: 'fixed',
              top: `${popoverCoords.top}px`,
              left: `${popoverCoords.left}px`,
              width: '332px',
            }
      }
      className={
        popoverCoords.isMobileSheet
          ? 'w-full max-w-sm rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[var(--shadow-float)] p-4 space-y-3.5 text-[var(--text-primary)]'
          : 'z-[80] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-[var(--shadow-float)] p-4 space-y-3 text-[var(--text-primary)]'
      }
    >
      {/* Top Bar: Prev Month | Month Dropdown | Year Dropdown + Year Grid Toggle | Next Month */}
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() =>
            panelView === 'years'
              ? setYearGridStart((s) => Math.max(effectiveMinYear, s - 12))
              : shiftViewMonth(-1)
          }
          disabled={
            panelView === 'years' ? yearGridStart <= effectiveMinYear : !canGoPrevMonth
          }
          aria-label={panelView === 'years' ? 'Previous 12 years' : 'Previous month'}
          className="w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 flex-1 justify-center min-w-0">
          {panelView === 'days' && (
            <select
              aria-label="Select month"
              value={viewMonth}
              onChange={(e) => {
                const nextM = Number(e.target.value);
                setViewMonth(nextM);
                const maxD = getDaysInYearMonth(viewYear, nextM);
                const day = Math.min(getDayOfDateKey(focusedDateKey) || 1, maxD);
                setFocusedDateKey(makeDateKey(viewYear, nextM, day));
              }}
              className="h-9 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] px-2 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer max-w-[116px]"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Select year"
            value={viewYear}
            onChange={(e) => {
              const nextY = Number(e.target.value);
              setViewYear(nextY);
              setYearGridStart(Math.floor(nextY / 12) * 12);
              const maxD = getDaysInYearMonth(nextY, viewMonth);
              const day = Math.min(getDayOfDateKey(focusedDateKey) || 1, maxD);
              setFocusedDateKey(makeDateKey(nextY, viewMonth, day));
              if (panelView === 'years') setPanelView('days');
            }}
            className="h-9 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] px-2 text-xs font-rounded font-bold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setYearGridStart(Math.floor(viewYear / 12) * 12);
              setPanelView((v) => (v === 'days' ? 'years' : 'days'));
            }}
            aria-label={panelView === 'days' ? 'Browse years grid' : 'Back to days calendar'}
            title={panelView === 'days' ? 'Quick year picker' : 'Back to calendar'}
            className={`h-9 px-2 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-0.5 transition-colors cursor-pointer shrink-0 ${
              panelView === 'years'
                ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] border-[var(--accent-primary)]'
                : 'bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--accent-soft)]'
            }`}
          >
            <span>{panelView === 'years' ? 'Days' : 'Year'}</span>
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            panelView === 'years'
              ? setYearGridStart((s) => Math.min(effectiveMaxYear - 11, s + 12))
              : shiftViewMonth(1)
          }
          disabled={
            panelView === 'years' ? yearGridStart + 11 >= effectiveMaxYear : !canGoNextMonth
          }
          aria-label={panelView === 'years' ? 'Next 12 years' : 'Next month'}
          className="w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Direct Year Grid View (ideal for birthdays decades ago!) */}
      {panelView === 'years' ? (
        <div className="space-y-2">
          <p className="text-[11px] text-center text-[var(--text-muted)] font-medium">
            {yearGridStart} – {yearGridStart + 11}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {yearGridCells.map((yr) => {
              const outOfRange = yr < effectiveMinYear || yr > effectiveMaxYear;
              const isSelectedYear = yr === viewYear;
              const isCurrentYear = yr === getYearOfDateKey(todayKey);
              return (
                <button
                  key={yr}
                  type="button"
                  disabled={outOfRange}
                  onClick={() => {
                    setViewYear(yr);
                    const maxD = getDaysInYearMonth(yr, viewMonth);
                    const day = Math.min(getDayOfDateKey(focusedDateKey) || 1, maxD);
                    setFocusedDateKey(makeDateKey(yr, viewMonth, day));
                    setPanelView('days');
                  }}
                  className={`min-h-[42px] rounded-xl text-sm font-rounded font-semibold transition-all cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                    isSelectedYear
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                      : isCurrentYear
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/50'
                        : 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Days Grid View */
        <div role="grid" aria-label={`${MONTH_NAMES[viewMonth - 1]} ${viewYear}`} onKeyDown={handleGridKeyDown}>
          <div role="row" className="grid grid-cols-7 gap-1 mb-1.5">
            {WEEKDAY_HEADERS.map((wd) => (
              <div
                key={wd}
                role="columnheader"
                className="text-center text-[11px] font-semibold text-[var(--text-muted)] py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateKey || cell.dayNumber === null) {
                return <div key={`empty-${idx}`} className="h-10" aria-hidden="true" />;
              }

              const inBounds = isDateWithinBounds(cell.dateKey, min, max);
              const isSelected = value === cell.dateKey;
              const isToday = cell.dateKey === todayKey;
              const isFocused = focusedDateKey === cell.dateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  role="gridcell"
                  data-date={cell.dateKey}
                  disabled={!inBounds}
                  aria-disabled={!inBounds}
                  aria-selected={isSelected}
                  aria-label={`${formatDayMonthYear(cell.dateKey)}${isToday ? ' (Today)' : ''}`}
                  tabIndex={isFocused ? 0 : -1}
                  onClick={() => commitDateKey(cell.dateKey!, true)}
                  className={`relative h-10 w-full rounded-xl text-sm font-rounded font-semibold flex flex-col items-center justify-center transition-all cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-[var(--accent-primary)] text-[var(--text-on-accent)] shadow-sm'
                      : isToday
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/60'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>{cell.dayNumber}</span>
                  {isToday && (
                    <span
                      className={`w-1 h-1 rounded-full absolute bottom-1 ${
                        isSelected ? 'bg-[var(--text-on-accent)]' : 'bg-[var(--accent-primary)]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Quick Controls */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
        <div className="flex items-center gap-1.5">
          {canSelectToday && (
            <button
              type="button"
              onClick={() => commitDateKey(todayKey, true)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
          {clearable && !required && value && (
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setInputText('');
                onChange('');
                closeCalendar(true);
              }}
              className="px-2.5 py-1.5 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => closeCalendar(true)}
          className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] font-medium transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs sm:text-sm font-medium text-[var(--text-primary)] mb-1.5"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center w-full">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="text"
          autoComplete="off"
          aria-label={ariaLabel ?? label}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? dialogId : undefined}
          aria-invalid={Boolean(validationError)}
          value={inputText}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          onChange={handleManualInputChange}
          onBlur={handleManualInputBlur}
          onKeyDown={handleInputKeyDown}
          onClick={() => {
            if (!open && !disabled) openCalendar();
          }}
          className={`w-full min-w-[165px] min-h-[46px] bg-[var(--bg-surface)] text-[var(--text-primary)] border rounded-xl pl-3.5 pr-11 py-2.5 text-base sm:text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] disabled:opacity-50 ${
            validationError
              ? 'border-[var(--status-missed)] focus:border-[var(--status-missed)]'
              : 'border-[var(--border-strong)] focus:border-[var(--accent-primary)]'
          }`}
        />

        {clearable && !required && value && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              setValidationError(null);
              setInputText('');
              onChange('');
            }}
            aria-label="Clear date"
            className="absolute right-10 w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          disabled={disabled}
          onClick={() => (open ? closeCalendar(false) : openCalendar())}
          aria-label="Open calendar"
          aria-expanded={open}
          className="absolute right-1.5 w-9 h-9 rounded-lg flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer disabled:opacity-40"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>

      {validationError && (
        <p role="alert" className="text-[11px] text-[var(--status-missed)] mt-1">
          {validationError}
        </p>
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          popoverCoords.isMobileSheet ? (
            <div
              className="fixed inset-0 z-[80] bg-black/45 flex items-end sm:items-center justify-center p-3 pb-6 safe-bottom"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) closeCalendar(false);
              }}
            >
              {calendarContent}
            </div>
          ) : (
            calendarContent
          ),
          document.body
        )}
    </div>
  );
};

/** Backward-compatible alias so all existing imports automatically use the custom DatePicker */
export const DatePickerInput = DatePicker;
