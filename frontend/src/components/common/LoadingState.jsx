import { Skeleton } from '../ui/Skeleton';

export function LoadingState({ message = 'Loading environmental intelligence...', cards = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="flex items-center gap-2.5">
        <span className="inline-block h-2 w-2 rounded-full bg-[#167D8D] animate-ping" />
        <p className="text-xs font-semibold text-slate-500 tracking-wide">{message}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 space-y-3 shadow-xs">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
