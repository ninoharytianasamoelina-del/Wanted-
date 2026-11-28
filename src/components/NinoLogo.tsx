import React from 'react';

interface NinoLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export const NinoLogo: React.FC<NinoLogoProps> = ({
  compact = false,
  darkSurface = false,
}) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <div
        className={`relative flex items-center justify-center rounded-xl border ${
          darkSurface
            ? 'bg-gradient-to-b from-amber-400/20 via-amber-500/10 to-transparent border-amber-400/45 shadow-[0_0_18px_-4px_rgba(245,158,11,0.5)]'
            : 'bg-gradient-to-b from-amber-50 to-amber-100/70 border-amber-300 shadow-sm'
        } ${compact ? 'h-9 w-9' : 'h-11 w-11'}`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={compact ? 'h-5 w-5' : 'h-6 w-6'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ninoCrownGrad" x1="4" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="50%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <path
            d="M5 25L3.5 11.5L11.5 17.5L18 7.5L24.5 17.5L32.5 11.5L31 25H5Z"
            fill="url(#ninoCrownGrad)"
            stroke="#F59E0B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="5" y="27" width="26" height="3.2" rx="1.5" fill="url(#ninoCrownGrad)" />
          <circle cx="18" cy="6" r="1.8" fill="#F59E0B" />
          <circle cx="3.5" cy="10" r="1.4" fill="#FBBF24" />
          <circle cx="32.5" cy="10" r="1.4" fill="#FBBF24" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display text-lg sm:text-xl font-extrabold tracking-wider whitespace-nowrap ${
            darkSurface
              ? 'bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-transparent'
              : 'text-slate-900'
          }`}
        >
          WANTED
        </span>
        {!compact && (
          <span
            className={`text-[10px] font-semibold tracking-[0.16em] whitespace-nowrap mt-0.5 ${
              darkSurface ? 'text-amber-300/80' : 'text-amber-700'
            }`}
          >
            ANALYSIS PLATFORM
          </span>
        )}
      </div>
    </div>
  );
};
