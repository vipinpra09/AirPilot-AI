import { RefreshCw, ShieldAlert } from 'lucide-react';
import { formatTimestamp, getAqiVisuals } from '../../lib/aqiUtils';
import { cn } from '../../lib/utils';
import { DataSourceBadge } from '../common/DataSourceBadge';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';

const CPCB_SCALE_BANDS = [
  { label: 'Good', range: '0–50', color: 'bg-emerald-500', width: '10%' },
  { label: 'Satisfactory', range: '51–100', color: 'bg-lime-500', width: '10%' },
  { label: 'Moderate', range: '101–200', color: 'bg-amber-400', width: '20%' },
  { label: 'Poor', range: '201–300', color: 'bg-orange-500', width: '20%' },
  { label: 'Very Poor', range: '301–400', color: 'bg-red-500', width: '20%' },
  { label: 'Severe', range: '401–500', color: 'bg-rose-800', width: '20%' },
];

export function AqiHeroCard({ aqData, onRefresh, isRefreshing }) {
  const primary = aqData?.primary;
  const visuals = getAqiVisuals(primary?.aqi);
  const aqiNum = typeof primary?.aqi === 'number' ? primary.aqi : null;
  const markerPct = aqiNum !== null ? Math.min(98, Math.max(2, Math.round((aqiNum / 500) * 100))) : null;

  return (
    <Card className="overflow-hidden border-slate-200/90 shadow-md">
      <div className="relative bg-gradient-to-r from-[#0B2239] via-[#123D5D] to-[#167D8D] px-6 py-5 text-white overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#5CD0B7]/20 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#7CEAD2]">
              Indian CPCB National Air Quality Index
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight">
              {aqData?.location?.name || 'Selected Location'}
            </h2>
            <p className="text-xs text-slate-200/90 mt-1">
              Source: {primary?.sourceName || 'Unavailable'} • Updated {formatTimestamp(primary?.measuredAt)}
            </p>
          </div>
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="bg-white/12 border-white/25 text-white hover:bg-white/22 hover:border-white/40"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          )}
        </div>
      </div>

      <CardContent className="p-6 space-y-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <div
              className={cn(
                'flex h-24 w-24 sm:h-26 sm:w-26 shrink-0 flex-col items-center justify-center rounded-2xl border-2 shadow-xs',
                visuals.bgClass
              )}
            >
              <span className={cn('text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums', visuals.textColor)}>
                {primary?.aqi ?? '—'}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mt-0.5">CPCB AQI</span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={cn('rounded-full px-3.5 py-1 text-xs font-bold shadow-2xs', visuals.badgeClass)}>
                  {primary?.category?.label || 'Unavailable'}
                </span>
                {primary?.dominantPollutant && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                    Dominant Pollutant:{' '}
                    <strong className="text-[#0B2239]">{primary.dominantPollutant.label}</strong>
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 max-w-xl leading-relaxed">
                {primary?.category?.healthImpact || 'Pollutant data is currently insufficient to classify air quality.'}
              </p>
            </div>
          </div>

          {/* Visual 0-500 CPCB Spectrum */}
          <div className="lg:w-72 shrink-0 space-y-1.5 rounded-2xl border border-slate-200/80 bg-[#F2F7FA]/80 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>CPCB Scale Spectrum</span>
              <span className="tabular-nums text-[#0B2239]">{aqiNum !== null ? `${aqiNum} / 500` : 'N/A'}</span>
            </div>
            <div className="relative pt-2 pb-1">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                {CPCB_SCALE_BANDS.map((band) => (
                  <div
                    key={band.label}
                    className={cn('h-full', band.color)}
                    style={{ width: band.width }}
                    title={`${band.label} (${band.range})`}
                  />
                ))}
              </div>
              {markerPct !== null && (
                <div
                  className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${markerPct}%` }}
                >
                  <span className="h-4 w-1.5 rounded-full bg-[#0B2239] ring-2 ring-white shadow-sm" />
                </div>
              )}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-medium tabular-nums">
              <span>0 Good</span>
              <span>200 Mod</span>
              <span>500 Severe</span>
            </div>
          </div>
        </div>

        <DataSourceBadge primary={primary} />

        {aqData?.fallbackUsed && aqData?.fallbackReason && (
          <Alert tone="info" title="Data Source Notice">
            {aqData.fallbackReason}
          </Alert>
        )}

        {primary && !primary.isOfficialCpcbSufficient && primary.insufficiencyReason && (
          <Alert tone="warning" title="CPCB Data Sufficiency Notice">
            <span className="inline-flex items-center gap-1">
              <ShieldAlert className="h-3.5 w-3.5 inline" /> {primary.insufficiencyReason}
            </span>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
