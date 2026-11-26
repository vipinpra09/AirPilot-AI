import { cn } from '../../lib/utils';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#167D8D] to-[#126977] text-white hover:from-[#126977] hover:to-[#0F5763] shadow-sm shadow-[#167D8D]/20',
  secondary:
    'bg-[#0B2239] text-white hover:bg-[#163654] shadow-sm shadow-[#0B2239]/15',
  outline:
    'border border-slate-200/90 bg-white/95 text-[#0B2239] hover:border-slate-300 hover:bg-slate-50/90 shadow-2xs',
  ghost:
    'text-[#0B2239] hover:bg-slate-100/80',
  danger:
    'bg-red-600 text-white hover:bg-red-700 shadow-sm shadow-red-600/20',
  mint:
    'bg-[#5CD0B7]/20 text-[#0B2239] hover:bg-[#5CD0B7]/35 border border-[#5CD0B7]/45',
};

const SIZES = {
  sm: 'h-8.5 px-3.5 text-xs rounded-xl',
  md: 'h-10 px-4.5 text-sm rounded-xl',
  lg: 'h-11.5 px-6 text-sm sm:text-base rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#167D8D]',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
