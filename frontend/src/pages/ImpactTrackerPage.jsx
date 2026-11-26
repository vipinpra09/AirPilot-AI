import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Calendar, Leaf, PlusCircle, Shield, TrendingDown } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/apiClient';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';

export default function ImpactTrackerPage() {
  const qc = useQueryClient();
  const [actionType, setActionType] = useState('public_transit_commute');
  const [title, setTitle] = useState('Metro commute to work');
  const [distanceKm, setDistanceKm] = useState(12);
  const [feedback, setFeedback] = useState(null);

  const summaryQuery = useQuery({
    queryKey: ['impact', 'summary'],
    queryFn: () => apiRequest('/impact/summary'),
  });

  const actionsQuery = useQuery({
    queryKey: ['actions', 'list'],
    queryFn: () => apiRequest('/actions?limit=15'),
  });

  const createAction = useMutation({
    mutationFn: () =>
      apiRequest('/actions', {
        method: 'POST',
        body: {
          action_type: actionType,
          title,
          distance_km: Number(distanceKm || 0),
          replaced_mode: 'petrol_car',
        },
      }),
    onSuccess: (res) => {
      setFeedback(`Logged "${res.action.title}" (${res.action.benefit_domain.replace('_', ' ')}).`);
      qc.invalidateQueries({ queryKey: ['impact'] });
      qc.invalidateQueries({ queryKey: ['actions'] });
    },
  });

  if (summaryQuery.isLoading) return <LoadingState message="Loading personal impact & exposure metrics..." />;
  if (summaryQuery.isError) return <ErrorState message={summaryQuery.error?.message} onRetry={() => summaryQuery.refetch()} />;

  const summary = summaryQuery.data;
  const achievements = summary?.achievements || [];
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Measurable Progress"
        title="Environmental Impact & Exposure Tracker"
        subtitle="Track lower-emission actions separately from personal exposure protection—with transparent CO₂e estimates."
      />

      <Alert tone="info" title="Scientific Integrity Separation">
        {summary?.methodologyNotice}
      </Alert>

      {/* Weekly & Monthly KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card interactive className="border-t-4 border-t-[#167D8D]">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">Weekly CO₂e Avoided (Est.)</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#167D8D] tabular-nums">
                {summary?.weekly?.co2eAvoidedKg ?? 0} kg
              </p>
              <p className="text-xs text-slate-500 mt-1">{summary?.weekly?.emissionActions ?? 0} emission actions</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#167D8D]/12 text-[#167D8D]">
              <TrendingDown className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
        <Card interactive className="border-t-4 border-t-[#0B2239]">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">30-Day CO₂e Avoided (Est.)</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0B2239] tabular-nums">
                {summary?.monthly?.co2eAvoidedKg ?? 0} kg
              </p>
              <p className="text-xs text-slate-500 mt-1">{summary?.monthly?.emissionActions ?? 0} emission actions</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B2239]/10 text-[#0B2239]">
              <Calendar className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
        <Card interactive className="border-t-4 border-t-emerald-600">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">Weekly Exposure Protection</p>
              <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {summary?.weekly?.exposureActions ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Actions protecting household air</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Shield className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
        <Card interactive className="border-t-4 border-t-[#5CD0B7]">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">30-Day Exposure Protection</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#0B2239] tabular-nums">
                {summary?.monthly?.exposureActions ?? 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Purifier, mask & ventilation steps</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5CD0B7]/25 text-[#0B2239]">
              <Leaf className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Log Action Form */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4 text-[#167D8D]" />
            Log Sustainable or Protective Action
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {feedback && <Alert tone="success">{feedback}</Alert>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createAction.mutate();
            }}
            className="grid gap-3.5 sm:grid-cols-4 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Action Type</label>
              <Select value={actionType} onChange={(e) => setActionType(e.target.value)}>
                <optgroup label="Environmental Emissions Reduction">
                  <option value="public_transit_commute">Public Transit Commute</option>
                  <option value="carpool_commute">Carpool Commute</option>
                  <option value="cycling_commute">Cycling Commute</option>
                  <option value="walking_commute">Walking Commute</option>
                  <option value="ev_commute">EV Commute</option>
                  <option value="work_from_home">Work from Home</option>
                </optgroup>
                <optgroup label="Personal Exposure Management">
                  <option value="hepa_purifier_schedule">Ran HEPA Purifier</option>
                  <option value="window_ventilation_timing">Timed Window Ventilation</option>
                  <option value="n95_mask_protection">Wore N95 Mask Outdoors</option>
                  <option value="clean_cooking_ventilation">Used Kitchen Exhaust</option>
                </optgroup>
              </Select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Distance (km, if commute)</label>
              <Input type="number" min={0} max={500} value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} />
            </div>

            <Button type="submit" disabled={createAction.isPending}>
              {createAction.isPending ? 'Saving...' : 'Log Action'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Progress Chart */}
        <Card>
          <CardHeader>
            <CardTitle>30-Day Estimated CO₂e Avoided (kg)</CardTitle>
          </CardHeader>
          <CardContent>
            {summary?.dailySeries?.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '14px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 10px 25px -5px rgba(11, 34, 57, 0.12)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="co2eAvoidedKg" fill="#167D8D" radius={[8, 8, 0, 0]} name="CO₂e Avoided (kg)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-10 text-center rounded-xl bg-[#F2F7FA]/70">
                Log your first commute or exposure action above to see daily progress.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Achievements */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#167D8D]" />
              Sustainability & Protection Milestones
            </CardTitle>
            <Badge tone="teal">{unlockedCount} / {achievements.length} Unlocked</Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`rounded-2xl border p-3.5 transition-all ${
                  ach.unlocked
                    ? 'border-[#5CD0B7] bg-[#5CD0B7]/12 shadow-2xs'
                    : 'border-slate-200 bg-slate-50/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#0B2239]">{ach.title}</p>
                  <Badge tone={ach.unlocked ? 'success' : 'neutral'}>
                    {ach.unlocked ? 'Unlocked' : 'Locked'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{ach.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Action History */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Action History</CardTitle>
        </CardHeader>
        <CardContent>
          {(actionsQuery.data?.items || []).length === 0 ? (
            <EmptyState
              icon={Leaf}
              title="No Logged Actions Yet"
              description="Use the form above or log a green commute trip to start tracking CO₂e avoided and indoor exposure actions."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {actionsQuery.data.items.map((act) => (
                <div key={act.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                        act.benefit_domain === 'environmental_emissions'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-[#167D8D]/10 text-[#167D8D]'
                      }`}
                    >
                      {act.benefit_domain === 'environmental_emissions' ? (
                        <Leaf className="h-4 w-4" />
                      ) : (
                        <Shield className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-[#0B2239]">{act.title}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(act.performed_at).toLocaleDateString()} •{' '}
                        {act.benefit_domain === 'environmental_emissions'
                          ? 'Environmental Emissions'
                          : 'Personal Exposure'}
                      </p>
                    </div>
                  </div>
                  <Badge tone={act.benefit_domain === 'environmental_emissions' ? 'success' : 'mint'}>
                    {act.benefit_domain === 'environmental_emissions'
                      ? `${act.co2e_avoided_kg} kg CO₂e avoided`
                      : 'Exposure reduced'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
