import { useQuery } from '@tanstack/react-query';
import { MessageSquareWarning, Radio } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { useCurrentAirQuality } from '../hooks/useAirQuality';
import { apiRequest } from '../lib/apiClient';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { PollutionLeafletMap } from '../components/map/PollutionLeafletMap';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

export default function PollutionMapPage() {
  const { location } = useLocationContext();
  const aqQuery = useCurrentAirQuality(location);
  const reportsQuery = useQuery({
    queryKey: ['community', 'reports', 'map'],
    queryFn: () => apiRequest('/community/reports?limit=30'),
  });

  if (aqQuery.isLoading) return <LoadingState message="Loading spatial air quality map..." />;
  if (aqQuery.isError) return <ErrorState message={aqQuery.error?.message} onRetry={() => aqQuery.refetch()} />;

  const stations = aqQuery.data?.nearbyStations || [];
  const reports = reportsQuery.data?.items || [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Spatial View"
        title="Interactive Pollution & Community Map"
        subtitle="OpenStreetMap view distinguishing measured stations, selected regional CPCB AQI, and unverified community reports."
      />

      <div className="flex flex-wrap gap-2">
        <Badge tone="teal">Selected Location (Primary CPCB AQI: {aqQuery.data?.primary?.aqi ?? 'N/A'})</Badge>
        <Badge tone="success">OpenAQ Ground Stations ({stations.length})</Badge>
        <Badge tone="warning">Unverified Community Reports ({reports.length})</Badge>
      </div>

      <Card className="overflow-hidden p-1.5">
        <ErrorBoundary title="Map widget could not render">
          <PollutionLeafletMap
            location={aqQuery.data?.location || location}
            primaryAqi={aqQuery.data?.primary?.aqi}
            stations={stations}
            communityReports={reports}
          />
        </ErrorBoundary>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Radio className="h-4 w-4 text-emerald-600" />
              Nearby OpenAQ Stations ({stations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 space-y-2">
            {stations.length === 0 ? (
              <p className="text-xs text-slate-500">No active OpenAQ stations found within 25 km of this location.</p>
            ) : (
              stations.map((st) => (
                <div key={st.stationId} className="flex items-center justify-between gap-2 rounded-xl bg-[#F2F7FA]/80 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0B2239] truncate">{st.name}</p>
                    <p className="text-slate-500">{st.provider}</p>
                  </div>
                  <Badge tone="success">PM2.5: {st.pollutants?.pm25 ?? 'N/A'}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MessageSquareWarning className="h-4 w-4 text-amber-600" />
              Recent Citizen Reports ({reports.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 space-y-2">
            {reports.length === 0 ? (
              <p className="text-xs text-slate-500">No citizen-submitted reports pinned on the map yet.</p>
            ) : (
              reports.slice(0, 4).map((rep) => (
                <div key={rep.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/60 border border-amber-100 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0B2239] truncate">{rep.title}</p>
                    <p className="text-slate-500 truncate">{rep.location_name}</p>
                  </div>
                  <Badge tone="warning">{rep.severity}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4 text-xs text-slate-600 leading-relaxed">
          Map tiles &copy; OpenStreetMap contributors. Solid markers indicate environmental AQI calculations; dashed
          amber markers represent citizen-submitted neighborhood reports and are not official sensor measurements.
        </CardContent>
      </Card>
    </div>
  );
}
