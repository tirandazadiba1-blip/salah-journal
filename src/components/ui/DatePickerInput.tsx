import React, { useRef } from 'react';
import { Calendar } from 'lucide-react';

interface DatePickerInputProps {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Reliable, touch-friendly native date picker designed for iPad Safari, iOS, Android Chrome, and Desktop.
 * - Uses 16px base font size on touch viewports so Safari never auto-zooms or clips the picker.
 * - Clicking/tapping anywhere on the field or its calendar button triggers native showPicker() when supported
 *   and cleanly falls back to focus/click on iOS/iPadOS Safari.
 */
export const DatePickerInput: React.FC<DatePickerInputProps> = ({
  id,
  label,
  ariaLabel,
  value,
  onChange,
  min,
  max,
  required,
  disabled,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openNativePicker = () => {
    const el = inputRef.current;
    if (!el || disabled) return;
    el.focus();
    try {
      const pickerEl = el as HTMLInputElement & { showPicker?: () => void };
      if (typeof pickerEl.showPicker === 'function') {
        pickerEl.showPicker();
      } else {
        el.click();
      }
    } catch {
      // Safari / Firefox may restrict programmatic showPicker outside direct tap; focus already opens it on iOS/iPadOS
    }
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs sm:text-sm font-medium text-[var(--text-primary)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center w-full">
        <input
          ref={inputRef}
          id={id}
          type="date"
          aria-label={ariaLabel ?? label}
          value={value}
          min={min}
          max={max}
          required={required}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onClick={() => {
            // Ensure desktop Chrome/Edge also opens picker on clicking anywhere inside the input
            const el = inputRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
            if (el && typeof el.showPicker === 'function') {
              try {
                el.showPicker();
              } catch {
                // Ignore if already open or unsupported
              }
            }
          }}
          className="journal-date-input w-full min-w-[155px] min-h-[46px] bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-xl pl-3.5 pr-11 py-2.5 text-base sm:text-sm focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] disabled:opacity-50"
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={openNativePicker}
          aria-label="Open calendar"
          className="absolute right-1.5 w-9 h-9 rounded-lg flex items-center justify-center text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
