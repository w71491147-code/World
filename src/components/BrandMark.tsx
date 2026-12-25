import React, { useId } from 'react';

interface BrandMarkProps {
  size?: number;
  withOrb?: boolean;
  className?: string;
}

/**
 * Sharp futuristic faceted Z emblem rendered with pure vector gradients
 * so it stays crisp at every DPI with zero GPU blur cost on Android devices.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 36,
  withOrb = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-top`} x1="8" y1="8" x2="54" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#cbd5ff" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <linearGradient id={`${uid}-slash`} x1="48" y1="10" x2="14" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="42%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id={`${uid}-bot`} x1="10" y1="44" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0e7ff" />
          <stop offset="55%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id={`${uid}-edge`} x1="6" y1="10" x2="58" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
          <stop offset="62%" stopColor="#3b82f6" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#05060f" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft zero-cost radial halo */}
      <circle cx="32" cy="32" r="31" fill={`url(#${uid}-halo)`} />

      {withOrb && (
        <>
          <ellipse
            cx="32"
            cy="33"
            rx="29"
            ry="11"
            transform="rotate(-24 32 33)"
            stroke={`url(#${uid}-edge)`}
            strokeWidth="2"
            opacity="0.72"
          />
          <circle
            cx="32"
            cy="32"
            r="23"
            fill="#070a18"
            fillOpacity="0.92"
            stroke={`url(#${uid}-edge)`}
            strokeWidth="2"
          />
        </>
      )}

      {/* Angled outer bevel backing */}
      <path
        d="M14 14H54L46.5 23.5H27.5L51 43L43 51H10L17.5 41.5H36.5L12 22L14 14Z"
        fill="#0b1026"
        fillOpacity="0.6"
      />

      {/* Top chrome bar */}
      <path
        d="M16.5 13H54.5L47.5 22.5H12.5L16.5 13Z"
        fill={`url(#${uid}-top)`}
        stroke="#e0f2fe"
        strokeOpacity="0.45"
        strokeWidth="0.7"
      />

      {/* Bottom violet-chrome bar */}
      <path
        d="M16.5 41.5H51.5L47.5 51H9.5L16.5 41.5Z"
        fill={`url(#${uid}-bot)`}
        stroke="#c4b5fd"
        strokeOpacity="0.45"
        strokeWidth="0.7"
      />

      {/* Central electric-blue to neon-violet razor slash */}
      <path
        d="M42.5 13H54.5L21.5 51H9.5L42.5 13Z"
        fill={`url(#${uid}-slash)`}
        stroke="#bae6fd"
        strokeOpacity="0.6"
        strokeWidth="0.8"
      />

      {/* Crisp internal specular edge */}
      <path
        d="M46.5 15.2L17 49"
        stroke="#ffffff"
        strokeOpacity="0.55"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

interface BrandLockupProps {
  compact?: boolean;
  hero?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  compact = false,
  hero = false,
  showTagline = false,
  className = '',
}) => {
  const iconSize = hero ? 54 : compact ? 38 : 44;

  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0 ${className}`}>
      <BrandMark size={iconSize} withOrb={hero} className="shrink-0" />
      <span className="flex flex-col leading-[0.95] text-left min-w-0">
        {hero ? (
          <span className="font-display font-bold tracking-[0.14em] text-white text-sm sm:text-base whitespace-nowrap">
            PROJECT{' '}
            <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-sky-300 bg-clip-text text-transparent">
              ZERO
            </span>
          </span>
        ) : (
          <>
            <span
              className={`font-display font-bold tracking-[0.16em] text-white whitespace-nowrap ${
                compact ? 'text-[11px]' : 'text-[12px]'
              }`}
            >
              PROJECT
            </span>
            <span
              className={`font-display font-bold tracking-[0.13em] bg-gradient-to-r from-violet-400 via-indigo-300 to-sky-300 bg-clip-text text-transparent whitespace-nowrap ${
                compact ? 'text-[16px]' : 'text-[21px]'
              }`}
            >
              ZERO
            </span>
          </>
        )}
        {showTagline && (
          <span className="mt-1 text-[10px] sm:text-[11px] font-medium tracking-[0.2em] text-slate-200/85 whitespace-nowrap">
            CREATE BEYOND REALITY
          </span>
        )}
      </span>
    </span>
  );
};
