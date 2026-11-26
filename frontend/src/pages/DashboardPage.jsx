import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bot, CalendarClock, Home, Leaf, Map, Sparkles } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import {
  useAirQualityForecast,
  useAirQualityHistory,
  useCurrentAirQuality,
} from '../hooks/useAirQuality';
import { useCurrentWeather } from '../hooks/useWeather';
import { apiRequest } from '../lib/apiClient';
import { AqiHeroCard } from '../components/dashboard/AqiHeroCard';
import { PollutantGrid } from '../components/dashboard/PollutantGrid';
import { TrendChart } from '../components/dashboard/TrendChart';
import { WeatherStrip } from '../components/dashboard/WeatherStrip';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

const MODULE_SHORTCUTS = [
  { to: '/planner', title: 'Daily Routine', desc: 'Morning-to-night exposure plan', icon: CalendarClock },
  { to: '/indoor-advisor', title: 'Indoor Advisor', desc: 'Window & HEPA timing', icon: Home },
  { to: '/green-commute', title: 'Green Commute', desc: 'Exposure vs CO₂e matrix', icon: Leaf },
  { to: '/map', title: 'Pollution Map', desc: 'Nearby stations & reports', icon: Map },
];

export default function DashboardPage() {
  const { location } = useLocationContext();
  const aqQuery = useCurrentAirQuality(location);
  const wxQuery = useCurrentWeather(location);
  const forecastQuery = useAirQualityForecast(location, 24);
  const historyQuery = useAirQualityHistory(location, 2);

  const explainMutation = useMutation({
    mutationFn: () =>
      apiRequest('/ai/explain-aqi', {
        method: 'POST',
        body: {
          lat: location.latitude,
          lon: location.longitude,
          locationName: location.name,
        },
      }),
  });

  const handleRefresh = () => {
    aqQuery.refetch();
    wxQuery.refetch();
    forecastQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Real-Time Telemetry"
        title="Live Air Quality Dashboard"
        subtitle="Real-time CPCB AQI analysis, pollutant breakdown, weather dispersion, and AI insights."
        actions={
          <div className="flex gap-2">
            <Link to="/planner">
              <Button variant="outline" size="sm">
                <CalendarClock className="h-4 w-4" />
                Daily Planner
              </Button>
            </Link>
            <Link to="/assistant">
              <Button size="sm">
                <Bot className="h-4 w-4" />
                Ask AirPilot
              </Button>
            </Link>
          </div>
        }
      />

      {aqQuery.isLoading ? (
        <LoadingState message="Fetching live air quality and meteorological context..." />
      ) : aqQuery.isError ? (
        <ErrorState
          title="Unable to fetch air quality"
          message={aqQuery.error?.message}
          onRetry={handleRefresh}
        />
      ) : (
        <>
          <AqiHeroCard
            aqData={aqQuery.data}
            onRefresh={handleRefresh}
            isRefreshing={aqQuery.isFetching}
          />

          <PollutantGrid
            pollutants={aqQuery.data?.primary?.pollutants}
            subIndices={aqQuery.data?.primary?.subIndices}
          />

          {wxQuery.isSuccess && <WeatherStrip weather={wxQuery.data} />}

          {/* Quick Module Shortcuts */}
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            {MODULE_SHORTCUTS.map(({ to, title, desc, icon: Icon }) => (
              <Link key={to} to={to} className="group block">
                <Card interactive className="h-full">
                  <CardContent className="p-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#167D8D]/10 text-[#167D8D] group-hover:bg-[#167D8D] group-hover:text-white transition-colors">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B2239] truncate">{title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{desc}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#167D8D] shrink-0 transition-colors" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* AI Plain-Language Explainer */}
          <Card className="border-[#167D8D]/25">
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#167D8D]/12 text-[#167D8D]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  AI Air Quality Briefing
                </CardTitle>
                <p className="text-xs text-slate-500 mt-1">
                  Plain-language explanation grounded in current readings and weather dispersion.
                </p>
              </div>
              <Button
                size="sm"
                variant="mint"
                onClick={() => explainMutation.mutate()}
                disabled={explainMutation.isPending}
              >
                {explainMutation.isPending ? 'Analyzing...' : explainMutation.data ? 'Refresh Briefing' : 'Explain Today’s Air'}
              </Button>
            </CardHeader>
            <CardContent className="pt-4">
              {explainMutation.isError && (
                <ErrorState message={explainMutation.error?.message} onRetry={() => explainMutation.mutate()} />
              )}
              {explainMutation.data ? (
                <div className="space-y-3.5 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge tone={explainMutation.data.aiAvailable ? 'teal' : 'neutral'}>
                      {explainMutation.data.aiAvailable ? 'Gemini AI Summary' : 'Deterministic Engine Fallback'}
                    </Badge>
                  </div>
                  <p className="text-[#0B2239] leading-relaxed font-medium">{explainMutation.data.plainLanguageSummary}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-[#F2F7FA] border border-slate-200/70 p-3.5">
                      <p className="text-xs font-bold text-[#0B2239] mb-1.5">Key Drivers</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {explainMutation.data.keyDrivers?.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-[#F2F7FA] border border-slate-200/70 p-3.5">
                      <p className="text-xs font-bold text-[#0B2239] mb-1.5">Actionable Takeaways</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                        {explainMutation.data.actionableTakeaways?.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{explainMutation.data.dataLimitations}</p>
                </div>
              ) : (
                <p className="text-sm text-slate-500 leading-relaxed">
                  Click <strong className="text-[#0B2239]">Explain Today’s Air</strong> to generate a concise explanation of what is driving today’s AQI and how wind and humidity affect pollution buildup.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <TrendChart
              title="24-Hour CPCB AQI Forecast"
              subtitle="Hourly atmospheric dispersion projection (Open-Meteo CAMS)"
              points={forecastQuery.data?.points}
              dataKey="aqi"
              color="#167D8D"
              badgeLabel="Modeled Forecast"
            />
            <TrendChart
              title="48-Hour Pollution Trend"
              subtitle="Recent PM2.5 / AQI trajectory"
              points={historyQuery.data?.points}
              dataKey="pm25"
              color="#0B2239"
              badgeLabel="Historical Reanalysis"
            />
          </div>
        </>
      )}
    </div>
  );
}
