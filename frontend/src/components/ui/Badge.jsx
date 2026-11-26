import { cn } from '../../lib/utils';

const TONES = {
  neutral: 'bg-slate-100/90 text-slate-700 border-slate-200/90',
  teal: 'bg-[#167D8D]/10 text-[#0F5E6B] border-[#167D8D]/25',
  mint: 'bg-[#5CD0B7]/20 text-[#0B2239] border-[#5CD0B7]/45',
  warning: 'bg-amber-50 text-amber-800 border-amber-200/90',
  danger: 'bg-red-50 text-red-700 border-red-200/90',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
};

export function Badge({ children, tone = 'neutral', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight',
        TONES[tone] || TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
