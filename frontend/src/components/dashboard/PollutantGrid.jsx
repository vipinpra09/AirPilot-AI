import { POLLUTANT_META } from '../../lib/aqiUtils';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../ui/Card';

function getBarTone(ratio) {
  if (ratio >= 100) return 'bg-red-500';
  if (ratio >= 75) return 'bg-orange-500';
  if (ratio >= 45) return 'bg-amber-400';
  return 'bg-[#167D8D]';
}

export function PollutantGrid({ pollutants = {}, subIndices = {} }) {
  const keys = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'];

  return (
    <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
      {keys.map((key) => {
        const meta = POLLUTANT_META[key];
        const value = pollutants?.[key];
        const sub = subIndices?.[key];
        const hasValue = value !== null && value !== undefined && !Number.isNaN(Number(value));
        const ratio = hasValue ? Math.min(100, Math.round((Number(value) / meta.safeLimit24h) * 100)) : 0;

        return (
          <Card key={key} interactive className="border-slate-200/85">
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-[#0B2239]">{meta.label}</span>
                {sub?.subIndex !== undefined && (
                  <span className="rounded-md bg-[#167D8D]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0F5E6B] tabular-nums">
                    SI {sub.subIndex}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-extrabold text-[#0B2239] tabular-nums">
                  {hasValue ? Number(value).toFixed(key === 'co' ? 2 : 1) : 'N/A'}
                </span>
                {hasValue && <span className="text-[11px] font-medium text-slate-500">{meta.unit}</span>}
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all duration-300', getBarTone(ratio))}
                  style={{ width: `${hasValue ? Math.max(8, ratio) : 0}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-500 truncate" title={meta.fullName}>
                {hasValue ? `CPCB 24h ref: ${meta.safeLimit24h} ${meta.unit}` : 'Reading unavailable'}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
