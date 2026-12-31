import React from 'react';
import type { ThemeId } from '../../domain/types';

interface ThemeDecorationsProps {
  theme: ThemeId;
  className?: string;
}

/**
 * Subtle, original hand-crafted SVG corner motifs that give each theme
 * a tactile digital stationery journal personality without visual clutter.
 */
export const ThemeCornerMotif: React.FC<ThemeDecorationsProps> = ({
  theme,
  className = '',
}) => {
  if (theme === 'matcha') {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none ${className}`}
      >
        <path
          d="M18 102C34 72 60 44 102 22"
          stroke="var(--accent-primary)"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.38"
        />
        <path
          d="M44 74C30 68 24 54 28 42C41 44 50 56 44 74Z"
          fill="var(--accent-soft)"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
          opacity="0.7"
        />
        <path
          d="M62 56C66 41 78 31 92 32C91 45 79 56 62 56Z"
          fill="var(--accent-soft)"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
          opacity="0.65"
        />
        <path
          d="M52 68C64 74 79 73 88 64C76 57 62 58 52 68Z"
          fill="var(--accent-secondary)"
          opacity="0.45"
        />
        <circle cx="96" cy="24" r="5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeWidth="1.2" opacity="0.7" />
        <circle cx="96" cy="24" r="1.8" fill="var(--accent-warm)" opacity="0.85" />
      </svg>
    );
  }

  if (theme === 'baby-pink') {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none ${className}`}
      >
        {/* Delicate ribbon bow */}
        <path
          d="M72 44C58 28 40 34 44 48C48 58 64 52 72 44Z"
          fill="var(--accent-soft)"
          stroke="var(--accent-primary)"
          strokeWidth="1.3"
          opacity="0.75"
        />
        <path
          d="M72 44C86 28 104 34 100 48C96 58 80 52 72 44Z"
          fill="var(--accent-soft)"
          stroke="var(--accent-primary)"
          strokeWidth="1.3"
          opacity="0.75"
        />
        <path
          d="M70 46C64 58 58 68 50 76M74 46C80 58 86 68 94 76"
          stroke="var(--accent-primary)"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.55"
        />
        <circle cx="72" cy="44" r="3.5" fill="var(--accent-primary)" opacity="0.7" />
        {/* Tiny heart & blossom */}
        <path
          d="M34 84C34 80 39 78 41 82C43 78 48 80 48 84C48 89 41 94 41 94C41 94 34 89 34 84Z"
          fill="var(--accent-secondary)"
          opacity="0.55"
        />
        <circle cx="96" cy="86" r="3" fill="var(--accent-soft)" stroke="var(--accent-primary)" strokeWidth="1" opacity="0.65" />
      </svg>
    );
  }

  if (theme === 'baby-blue') {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none select-none ${className}`}
      >
        {/* Soft cloud */}
        <path
          d="M32 82H86C93 82 98 77 98 71C98 65 93 60 87 60C86 50 77 44 68 46C63 39 51 40 47 49C39 49 32 55 32 63C26 64 22 69 22 74C22 79 26 82 32 82Z"
          fill="var(--accent-soft)"
          stroke="var(--accent-primary)"
          strokeWidth="1.2"
          opacity="0.7"
        />
        {/* Crescent moon */}
        <path
          d="M84 22C76 24 72 32 76 40C80 46 88 48 95 45C88 44 83 38 83 31C83 27 83.4 24.4 84 22Z"
          fill="var(--accent-warm)"
          opacity="0.65"
        />
        {/* Sparkle stars */}
        <path
          d="M36 28L38 33L43 35L38 37L36 42L34 37L29 35L34 33L36 28Z"
          fill="var(--accent-primary)"
          opacity="0.55"
        />
        <circle cx="56" cy="26" r="2" fill="var(--accent-primary)" opacity="0.45" />
      </svg>
    );
  }

  // Coffee minimalist aesthetic
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Minimalist ceramic cup & rising steam */}
      <path
        d="M42 64H82V76C82 87 73 95 62 95C51 95 42 87 42 76V64Z"
        fill="var(--accent-soft)"
        stroke="var(--accent-primary)"
        strokeWidth="1.4"
        opacity="0.75"
      />
      <path
        d="M82 68H88C92 68 95 71 95 75C95 79 92 82 88 82H82"
        stroke="var(--accent-primary)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M34 97H90"
        stroke="var(--accent-primary)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M54 54C52 48 56 44 54 38M64 52C62 46 66 42 64 36M73 54C71 48 75 44 73 39"
        stroke="var(--accent-secondary)"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
};

export const ThemeMiniBadgeIcon: React.FC<{ theme: ThemeId; className?: string }> = ({
  theme,
  className = 'w-5 h-5',
}) => {
  if (theme === 'matcha') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
        <path
          d="M5 19C6 11 11 6 19 5C18 13 13 18 5 19Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M5 19L13 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (theme === 'baby-pink') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
        <path
          d="M12 12C9 8 4 9 5 13C6 16 10 14 12 12ZM12 12C15 8 20 9 19 13C18 16 14 14 12 12Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 12L9 19M12 12L15 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (theme === 'baby-blue') {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
        <path
          d="M16 5C12.5 6 10.5 9.5 11.8 13C13 16 16.5 17.5 19.5 16.2C16.2 19.5 10.5 19.3 7.3 15.8C4.3 12.5 4.8 7.2 8.5 4.8C10.8 3.3 13.7 3.5 16 5Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M5 10H16V14.5C16 17.5 13.6 19.5 10.5 19.5C7.4 19.5 5 17.5 5 14.5V10Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M16 11.5H18C19.3 11.5 20 12.3 20 13.5C20 14.7 19.3 15.5 18 15.5H16" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 7C8 5.8 9.2 5 8.8 4M12 7C11.5 5.8 12.7 5 12.3 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};
