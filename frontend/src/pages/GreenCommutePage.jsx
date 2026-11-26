import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Leaf, Navigation, Sparkles } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { apiRequest } from '../lib/apiClient';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';

const MODE_TO_ACTION = {
  public_transit: 'public_transit_commute',
  carpool: 'carpool_commute',
  cycle: 'cycling_commute',
  walk: 'walking_commute',
  ev: 'ev_commute',
  remote: 'work_from_home',
};

export default function GreenCommutePage() {
  const { location } = useLocationContext();
  const qc = useQueryClient();
  const [distanceKm, setDistanceKm] = useState(10);
  const [replacedMode, setReplacedMode] = useState('petrol_car');
  const [loggedFeedback, setLoggedFeedback] = useState(null);

  const commuteMutation = useMutation({
    mutationFn: (dist) =>
      apiRequest('/ai/commute-advice', {
        method: 'POST',
        body: {
          lat: location.latitude,
          lon: location.longitude,
          locationName: location.name,
          distanceKm: Number(dist) || 8,
        },
      }),
  });

  const logMutation = useMutation({
    mutationFn: (opt) =>
      apiRequest('/actions', {
        method: 'POST',
        body: {
          action_type: MODE_TO_ACTION[opt.mode] || 'public_transit_commute',
          title: `${opt.label} (${distanceKm} km)`,
          distance_km: Number(distanceKm),
          replaced_mode: replacedMode,
          exposure_notes: opt.exposureNote,
        },
      }),
    onSuccess: (data) => {
      setLoggedFeedback(
        `Logged "${data.action.title}" — ${data.action.co2e_avoided_kg} kg CO₂e avoided.`
      );
      qc.invalidateQueries({ queryKey: ['impact'] });
      qc.invalidateQueries({ queryKey: ['actions'] });
    },
  });

  useEffect(() => {
    commuteMutation.mutate(distanceKm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.latitude, location.longitude]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Low-Emission Mobility"
        title="Green Commute Assistant"
        subtitle="Compare commute emissions against personal inhaled exposure—prioritizing health during severe smog."
      />

      <Card>
        <CardContent className="p-5 flex flex-wrap items-end gap-4">
          <div className="w-44">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="trip-distance">
              Trip Distance (km)
            </label>
            <Input
              id="trip-distance"
              type="number"
              min={0.5}
              max={200}
              step={0.5}
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
            />
          </div>

          <div className="w-60">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5" htmlFor="baseline-mode">
              Baseline Replaced Mode
            </label>
            <Select id="baseline-mode" value={replacedMode} onChange={(e) => setReplacedMode(e.target.value)}>
              <option value="petrol_car">Solo Petrol Car (0.171 kg/km)</option>
              <option value="diesel_car">Solo Diesel Car (0.168 kg/km)</option>
              <option value="two_wheeler">Petrol Two-Wheeler (0.056 kg/km)</option>
            </Select>
          </div>

          <Button onClick={() => commuteMutation.mutate(distanceKm)} disabled={commuteMutation.isPending}>
            <Navigation className="h-4 w-4" />
            {commuteMutation.isPending ? 'Evaluating...' : 'Compare Options'}
          </Button>
        </CardContent>
      </Card>

      {loggedFeedback && <Alert tone="success">{loggedFeedback}</Alert>}

      {commuteMutation.isPending && !commuteMutation.data ? (
        <LoadingState message="Calculating exposure vs. emissions trade-offs..." />
      ) : commuteMutation.isError ? (
        <ErrorState message={commuteMutation.error?.message} onRetry={() => commuteMutation.mutate(distanceKm)} />
      ) : commuteMutation.data ? (
        <>
          <Alert tone={commuteMutation.data.aqiReference > 200 ? 'warning' : 'info'} title="Exposure vs. Emissions Trade-off">
            {commuteMutation.data.aiAdvice?.exposureVsEmissionTradeoff || commuteMutation.data.tradeOffSummary}
          </Alert>

          {commuteMutation.data.aiAdvice?.practicalTips?.length > 0 && (
            <Card className="border-[#167D8D]/25">
              <CardHeader className="border-b border-slate-100 pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-[#167D8D]" />
                  Commute Protection Tips
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 grid gap-2 sm:grid-cols-3">
                {commuteMutation.data.aiAdvice.practicalTips.map((tip, i) => (
                  <div key={i} className="rounded-xl bg-[#F2F7FA]/80 p-3 text-xs text-slate-700 leading-relaxed">
                    {tip}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2">
                <Leaf className="h-4 w-4 text-[#167D8D]" />
                Commute Mode Comparison ({commuteMutation.data.distanceKm} km @ CPCB AQI {commuteMutation.data.aqiReference ?? 'N/A'})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Est. Emissions</th>
                    <th className="py-2.5 pr-4">CO₂e Avoided</th>
                    <th className="py-2.5 pr-4">Exposure Risk</th>
                    <th className="py-2.5 pr-4">Guidance</th>
                    <th className="py-2.5">Log Trip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {commuteMutation.data.options?.map((opt) => (
                    <tr
                      key={opt.mode}
                      className={
                        opt.recommended
                          ? 'bg-emerald-50/45 hover:bg-emerald-50/75 transition-colors'
                          : 'hover:bg-[#F2F7FA]/60 transition-colors'
                      }
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#0B2239]">{opt.label}</span>
                          {opt.recommended && <Badge tone="success">Best Balance</Badge>}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 tabular-nums">{opt.emissionsKgCo2e} kg CO₂e</td>
                      <td className="py-3.5 pr-4 text-emerald-700 font-semibold tabular-nums">
                        {opt.co2eAvoidedVsPetrolCarKg} kg
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          tone={
                            opt.exposureRisk === 'high'
                              ? 'danger'
                              : opt.exposureRisk === 'elevated'
                                ? 'warning'
                                : 'success'
                          }
                        >
                          {opt.exposureRisk}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 max-w-xs">
                        <div className="flex items-start gap-1.5">
                          {opt.recommended ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                          )}
                          <span>{opt.exposureNote}</span>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <Button
                          size="sm"
                          variant={opt.recommended ? 'primary' : 'outline'}
                          onClick={() => logMutation.mutate(opt)}
                          disabled={logMutation.isPending}
                        >
                          Log
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3.5 text-[11px] text-slate-500">
                Assumptions: Solo petrol car baseline 0.171 kg CO₂e/pkm; Metro/Urban bus 0.041 kg CO₂e/pkm; Carpool (3 occupants) 0.057 kg CO₂e/pkm; EV 0.068 kg CO₂e/pkm; Walking/Cycling 0 kg tailpipe CO₂e/pkm.
              </p>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
