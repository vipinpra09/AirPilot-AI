import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Fan, Home, Info, ShieldCheck, Sparkles, Wind } from 'lucide-react';
import { useEffect } from 'react';
import { useLocationContext } from '../contexts/LocationContext';
import { apiRequest } from '../lib/apiClient';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

const INDOOR_HABITS = [
  'Run kitchen exhaust chimney or open a dedicated kitchen window while frying or roasting.',
  'Prefer damp mopping and microfiber cloths over dry brooming to prevent PM10 dust resuspension.',
  'Keep HEPA purifiers at medium-to-high CADR in occupied bedrooms with doors closed during evening smog peaks.',
  'Inspect HEPA pre-filters every 2–4 weeks during high-dust winter months and replace clogged filters on schedule.',
];

export default function IndoorAirAdvisorPage() {
  const { location } = useLocationContext();

  const mutation = useMutation({
    mutationFn: () =>
      apiRequest('/ai/indoor-guidance', {
        method: 'POST',
        body: {
          lat: location.latitude,
          lon: location.longitude,
          locationName: location.name,
        },
      }),
  });

  useEffect(() => {
    mutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.latitude, location.longitude]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Home Air Practices"
        title="Indoor Air Quality Advisor"
        subtitle={`Ventilation timing, HEPA purifier guidance, and indoor source control informed by ${location.name}.`}
        actions={
          <Button variant="outline" size="sm" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            Refresh Guidance
          </Button>
        }
      />

      {mutation.isPending && !mutation.data ? (
        <LoadingState message="Analyzing outdoor-to-indoor ventilation conditions..." />
      ) : mutation.isError ? (
        <ErrorState message={mutation.error?.message} onRetry={() => mutation.mutate()} />
      ) : mutation.data ? (
        <>
          <Alert tone="warning" title="Estimated Indoor Guidance (No Indoor Sensor Connected)">
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0" /> {mutation.data.disclaimer}
            </span>
          </Alert>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card interactive>
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#167D8D]/12 text-[#167D8D]">
                    <Wind className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Natural Window Ventilation</p>
                    <p className="text-base font-bold text-[#0B2239] mt-0.5">
                      {mutation.data.shouldOpenWindows ? 'Safe to Open Windows Midday' : 'Keep Windows Closed During Peaks'}
                    </p>
                  </div>
                </div>
                <Badge tone={mutation.data.shouldOpenWindows ? 'success' : 'warning'}>
                  {mutation.data.shouldOpenWindows ? 'Ventilate' : 'Seal Peaks'}
                </Badge>
              </CardContent>
            </Card>

            <Card interactive>
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#5CD0B7]/25 text-[#0B2239]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Estimated Outdoor Infiltration Risk</p>
                    <p className="text-base font-bold text-[#0B2239] mt-0.5">{mutation.data.estimatedIndoorStatus}</p>
                  </div>
                </div>
                <Badge tone="mint">Estimated</Badge>
              </CardContent>
            </Card>
          </div>

          {mutation.data.aiGuidance && (
            <Card className="border-[#167D8D]/30">
              <CardHeader className="border-b border-slate-100 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#167D8D]" />
                    Tailored Home Briefing
                  </CardTitle>
                  <Badge tone="teal">Gemini AI</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3.5 text-sm">
                <p className="font-bold text-[#0B2239]">{mutation.data.aiGuidance.headline}</p>
                <p className="text-slate-700 leading-relaxed">{mutation.data.aiGuidance.ventilationWindowAdvice}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-[#F2F7FA] border border-slate-200/70 p-3.5">
                    <p className="text-xs font-bold text-[#0B2239] mb-1.5">Filtration & Dust Reduction</p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                      {mutation.data.aiGuidance.filtrationAndCleaningTips?.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl bg-[#F2F7FA] border border-slate-200/70 p-3.5">
                    <p className="text-xs font-bold text-[#0B2239] mb-1.5">Cooking & Indoor Sources</p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                      {mutation.data.aiGuidance.cookingAndSourceControl?.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {mutation.data.cards?.map((card) => (
              <Card key={card.topic} interactive>
                <CardContent className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {card.topic.includes('HEPA') ? (
                        <Fan className="h-4 w-4 text-[#167D8D]" />
                      ) : (
                        <Home className="h-4 w-4 text-[#167D8D]" />
                      )}
                      <h3 className="text-sm font-bold text-[#0B2239]">{card.topic}</h3>
                    </div>
                    <Badge tone="mint">Personal Exposure</Badge>
                  </div>
                  <p className="text-sm text-[#0B2239] leading-relaxed">{card.whatToDo}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.whyRecommended}</p>
                  <p className="text-xs font-semibold text-[#167D8D]">{card.expectedBenefit}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="border-b border-slate-100 pb-3">
              <CardTitle className="text-sm">Core Indoor Air Best Practices</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 grid gap-2.5 sm:grid-cols-2">
              {INDOOR_HABITS.map((tip) => (
                <div key={tip} className="flex items-start gap-2.5 rounded-xl bg-[#F2F7FA]/80 p-3 text-xs text-slate-700">
                  <CheckCircle2 className="h-4 w-4 text-[#167D8D] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{tip}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
