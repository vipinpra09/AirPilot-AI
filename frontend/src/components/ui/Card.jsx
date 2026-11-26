import { cn } from '../../lib/utils';

export function Card({ children, className, interactive = false, ...props }) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white/92 shadow-[0_2px_10px_-3px_rgba(11,34,57,0.06)] backdrop-blur-sm transition-all duration-200',
        interactive && 'hover:-translate-y-0.5 hover:border-[#167D8D]/35 hover:shadow-[0_10px_28px_-8px_rgba(11,34,57,0.12)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }) {
  return <div className={cn('px-5 pt-5 pb-3', className)}>{children}</div>;
}

export function CardTitle({ children, className }) {
  return <h3 className={cn('text-base font-bold tracking-tight text-[#0B2239]', className)}>{children}</h3>;
}

export function CardContent({ children, className }) {
  return <div className={cn('px-5 pb-5', className)}>{children}</div>;
}
