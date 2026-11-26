import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

const ALERT_STYLES = {
  info: {
    container: 'bg-[#167D8D]/[0.07] border-[#167D8D]/25 text-[#0B2239]',
    Icon: Info,
    iconBg: 'bg-[#167D8D]/12 text-[#167D8D]',
  },
  warning: {
    container: 'bg-amber-50/90 border-amber-200/90 text-amber-950',
    Icon: AlertTriangle,
    iconBg: 'bg-amber-100 text-amber-700',
  },
  error: {
    container: 'bg-red-50/90 border-red-200/90 text-red-900',
    Icon: AlertTriangle,
    iconBg: 'bg-red-100 text-red-600',
  },
  success: {
    container: 'bg-emerald-50/90 border-emerald-200/90 text-emerald-950',
    Icon: CheckCircle2,
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
};

export function Alert({ tone = 'info', title, children, className }) {
  const style = ALERT_STYLES[tone] || ALERT_STYLES.info;
  const Icon = style.Icon;
  return (
    <div role="alert" className={cn('flex gap-3 rounded-2xl border p-3.5 sm:p-4 text-sm shadow-2xs', style.container, className)}>
      <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg mt-0.5', style.iconBg)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="space-y-0.5 min-w-0">
        {title && <p className="font-bold text-xs sm:text-sm tracking-tight">{title}</p>}
        <div className="text-xs sm:text-sm opacity-90 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
