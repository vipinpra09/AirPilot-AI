import { cn } from '../../lib/utils';

/**
 * Custom AirPilot AI vector emblem — aerodynamic delta-wing compass over clean-air streamlines.
 */
export function BrandLogo({ size = 'md', showSubtitle = false, inverted = false, className }) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className={cn('relative shrink-0 drop-shadow-xs', iconSizes[size] || iconSizes.md)}>
        <svg viewBox="0 0 64 64" fill="none" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="airpilot-bg" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0B2239" />
              <stop offset="55%" stopColor="#147D8D" />
              <stop offset="100%" stopColor="#4FD1B8" />
            </linearGradient>
            <linearGradient id="airpilot-wing" x1="16" y1="16" x2="48" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#D7FFF5" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#airpilot-bg)" />
          <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="17.25" stroke="white" strokeOpacity="0.18" strokeWidth="1.5" />
          <path
            d="M16 39C22 34.8 28.2 34.8 34 38C39.6 41 44.2 40 48.5 36.2"
            stroke="#8BF2DC"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M18 46.2C23.5 43 29.4 43 34.5 45.6C39.2 47.9 43.3 47.2 46.8 44.5"
            stroke="#8BF2DC"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path d="M32 13L47 34.5L32 28.2L17 34.5L32 13Z" fill="url(#airpilot-wing)" />
          <circle cx="32" cy="23.2" r="2.3" fill="#147D8D" />
        </svg>
      </div>

      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'font-bold tracking-tight font-display',
              size === 'lg' ? 'text-lg' : 'text-sm sm:text-base',
              inverted ? 'text-white' : 'text-[#0B2239]'
            )}
          >
            AirPilot
          </span>
          <span
            className={cn(
              'rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase',
              inverted
                ? 'bg-[#62CDB5]/20 text-[#7CEAD2] border border-[#62CDB5]/30'
                : 'bg-[#167D8D]/12 text-[#10606D] border border-[#167D8D]/25'
            )}
          >
            AI
          </span>
        </div>
        {showSubtitle && (
          <p className={cn('text-[11px] font-medium', inverted ? 'text-slate-300' : 'text-[#167D8D]')}>
            Atmospheric Intelligence
          </p>
        )}
      </div>
    </div>
  );
}
