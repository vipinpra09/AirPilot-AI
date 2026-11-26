import { useState } from 'react';
import { Radio } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import {
  useAirQualityForecast,
  useAirQualityHistory,
  useCurrentAirQuality,
} from '../hooks/useAirQuality';
import { useWeatherForecast } from '../hooks/useWeather';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PollutantGrid } from '../components/dashboard/PollutantGrid';
import { TrendChart } from '../components/dashboard/TrendChart';
import { PageHeader } from '../components/layout/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatTimestamp, getAqiVisuals } from '../lib/aqiUtils';

const CPCB_LEGEND = [
  { label: 'Good', range: '0–50', impact: 'Minimal impact', chip: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { label: 'Satisfactory', range: '51–100', impact: 'Minor breathing discomfort to sensitive people', chip: 'bg-lime-100 text-lime-800 border-lime-200' },
  { label: 'Moderately Polluted', range: '101–200', impact: 'Discomfort to asthma/heart groups', chip: 'bg-amber-100 text-amber-800 border-amber-200' },
  { label: 'Poor', range: '201–300', impact: 'Discomfort to most on prolonged exposure', chip: 'bg-orange-100 text-orange-800 border-orange-200' },
  { label: 'Very Poor', range: '301–400', impact: 'Respiratory illness on prolonged exposure', chip: 'bg-red-100 text-red-800 border-red-200' },
  { label: 'Severe', range: '401–500', impact: 'Affects healthy people; serious impact on vulnerable groups', chip: 'bg-rose-100 text-rose-900 border-rose-300' },
];

export default function AirQualityDetailsPage() {
  const { location } = useLocationContext();
  const [days, setDays] = useState(3);
  const aqQuery = useCurrentAirQuality(location);
  const forecastQuery = useAirQualityForecast(location, 48);
  const historyQuery = useAirQualityHistory(location, days);
  const wxForecastQuery = useWeatherForecast(location, 24);

  if (aqQuery.isLoading) return <LoadingState message="Loading detailed pollutant breakdown..." />;
  if (aqQuery.isError) return <ErrorState message={aqQuery.error?.message} onRetry={() => aqQuery.refetch()} />;

  const primary = aqQuery.data?.primary;
  const stations = aqQuery.data?.nearbyStations || [];
  const visuals = getAqiVisuals(primary?.aqi);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Technical Telemetry"
        title="Air Quality Technical Details"
        subtitle={`CPCB India sub-index calculations, nearby monitoring stations, and 48h forecast for ${aqQuery.data?.location?.name}.`}
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">CPCB AQI</span>
            <span className={`text-base font-extrabold tabular-nums ${visuals.textColor}`}>
              {primary?.aqi ?? 'N/A'}
            </span>
            <Badge tone={primary?.dataType === 'measured' ? 'success' : 'teal'}>
              {primary?.category?.label || 'Unavailable'}
            </Badge>
          </div>
        }
      />

      <PollutantGrid pollutants={primary?.pollutants} subIndices={primary?.subIndices} />

      <div className="grid gap-5 lg:grid-cols-2">
        <TrendChart
          title="48-Hour CPCB AQI Forecast"
          subtitle="Hourly projected CPCB AQI"
          points={forecastQuery.data?.points}
          dataKey="aqi"
          color="#167D8D"
          badgeLabel="Forecast"
        />

        <div className="space-y-2">
          <div className="flex items-center justify-end gap-2">
            {[2, 3, 7].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-xl px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  days === d
                    ? 'bg-[#0B2239] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Past {d}d
              </button>
            ))}
          </div>
          <TrendChart
            title={`Past ${days}-Day PM2.5 History`}
            subtitle="Hourly PM2.5 (µg/m³)"
            points={historyQuery.data?.points}
            dataKey="pm25"
            color="#0B2239"
            badgeLabel="Historical"
          />
        </div>
      </div>

      {/* Nearby Ground Monitoring Stations (OpenAQ v3) */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4 flex flex-row items-center justify-between">
          <CardTitle>Nearby Measured Ground Stations (OpenAQ v3)</CardTitle>
          <Badge tone={stations.length > 0 ? 'success' : 'neutral'}>{stations.length} within 25 km</Badge>
        </CardHeader>
        <CardContent className="pt-4">
          {stations.length === 0 ? (
            <EmptyState
              icon={Radio}
              title="No Live Ground Stations Within 25 km"
              description="OpenAQ v3 returned no active monitoring stations nearby (or OPENAQ_API_KEY is omitted). Primary readings above clearly reflect the Open-Meteo CAMS atmospheric model."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Station</th>
                    <th className="py-2.5 pr-4">Provider</th>
                    <th className="py-2.5 pr-4">PM2.5</th>
                    <th className="py-2.5 pr-4">PM10</th>
                    <th className="py-2.5 pr-4">Freshness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stations.map((st) => (
                    <tr key={st.stationId} className="hover:bg-[#F2F7FA]/60 transition-colors">
                      <td className="py-3 pr-4 font-semibold text-[#0B2239]">{st.name}</td>
                      <td className="py-3 pr-4 text-slate-600">{st.provider}</td>
                      <td className="py-3 pr-4 tabular-nums">{st.pollutants?.pm25 ?? 'N/A'} µg/m³</td>
                      <td className="py-3 pr-4 tabular-nums">{st.pollutants?.pm10 ?? 'N/A'} µg/m³</td>
                      <td className="py-3 pr-4">
                        <Badge tone={st.freshness?.isStale ? 'warning' : 'success'}>
                          {st.freshness?.label || formatTimestamp(st.measuredAt)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {wxForecastQuery.data?.points?.length > 0 && (
        <TrendChart
          title="24-Hour Wind Speed Forecast"
          subtitle="Wind speed (km/h) strongly governs smog accumulation vs dispersion"
          points={wxForecastQuery.data.points}
          dataKey="windSpeedKmh"
          color="#0284C7"
          badgeLabel="Weather Forecast"
        />
      )}

      {/* Official Indian CPCB Reference Scale */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3.5">
          <CardTitle>Indian CPCB NAQI Category Reference</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {CPCB_LEGEND.map((band) => (
            <div key={band.label} className="rounded-xl border border-slate-200/80 bg-[#F2F7FA]/60 p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${band.chip}`}>
                  {band.label}
                </span>
                <span className="text-xs font-bold text-[#0B2239] tabular-nums">{band.range}</span>
              </div>
              <p className="text-xs text-slate-600">{band.impact}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
