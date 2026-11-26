import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const BASE_FIELD =
  'w-full rounded-xl border bg-white/95 px-3.5 py-2.5 text-sm text-[#0B2239] placeholder:text-slate-400 shadow-2xs transition-all focus:border-[#167D8D] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#167D8D]/15';

export const Input = forwardRef(function Input({ className, error, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(BASE_FIELD, error ? 'border-red-400' : 'border-slate-200/90 hover:border-slate-300', className)}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className, children, error, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(BASE_FIELD, error ? 'border-red-400' : 'border-slate-200/90 hover:border-slate-300', className)}
      {...props}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ className, error, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(BASE_FIELD, error ? 'border-red-400' : 'border-slate-200/90 hover:border-slate-300', className)}
      {...props}
    />
  );
});
