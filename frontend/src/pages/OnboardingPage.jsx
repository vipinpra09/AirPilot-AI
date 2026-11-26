import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { useUpdateProfile } from '../hooks/useProfile';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';

export default function OnboardingPage() {
  const { location } = useLocationContext();
  const updateProfile = useUpdateProfile();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  const { register, handleSubmit } = useForm({
    defaultValues: {
      household_size: 2,
      has_children: false,
      has_older_adults: false,
      has_outdoor_workers: false,
      exercise_habit: 'moderate',
      preferred_commute: 'public_transit',
      has_hepa_purifier: false,
      purifier_count: 0,
    },
  });

  const onSubmit = async (values) => {
    setError(null);
    try {
      await updateProfile.mutateAsync({
        ...values,
        household_size: Number(values.household_size),
        purifier_count: Number(values.purifier_count || 0),
        preferred_location_name: location.name,
        preferred_latitude: location.latitude,
        preferred_longitude: location.longitude,
        onboarding_completed: true,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to save onboarding preferences.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        eyebrow="Quick Household Setup"
        title="Welcome to AirPilot AI"
        subtitle="Tell us about your household so recommendations reflect your daily routine and exposure profile."
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semiboldsemibold text-slate-700 mb-1.5">Household Size</label>
                <Input type="number" min={1} max={30} {...register('household_size')} />
              </div>

              <div>
                <label className="block text-xs font-semiboldsemibold text-slate-700 mb-1.5">Exercise Habit</label>
                <Select {...register('exercise_habit')}>
                  <option value="sedentary">Mostly Indoors / Sedentary</option>
                  <option value="light">Light Walks</option>
                  <option value="moderate">Moderate Exercise</option>
                  <option value="vigorous">Vigorous Fitness</option>
                  <option value="outdoor_athlete">Outdoor Runner / Cyclist</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semiboldsemibold text-slate-700 mb-1.5">Primary Commute Mode</label>
                <Select {...register('preferred_commute')}>
                  <option value="public_transit">Metro / Bus Public Transit</option>
                  <option value="carpool">Carpool</option>
                  <option value="walk">Walking</option>
                  <option value="cycle">Cycling</option>
                  <option value="ev">Electric Vehicle</option>
                  <option value="petrol_car">Petrol Car</option>
                  <option value="diesel_car">Diesel Car</option>
                  <option value="two_wheeler">Two-Wheeler</option>
                  <option value="remote">Work / Study from Home</option>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-semiboldsemibold text-slate-700 mb-1.5">HEPA Purifiers at Home</label>
                <Input type="number" min={0} max={20} {...register('purifier_count')} />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <p className="text-[11px][11px] font-boldbold uppercase tracking-widestwidest text-slate-400400">
                Household Sensitivity Context
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  ['has_children', 'Children in the household'],
                  ['has_older_adults', 'Older adults (65+)'],
                  ['has_outdoor_workers', 'Outdoor workers'],
                  ['has_hepa_purifier', 'HEPA air purifier at home'],
                ].map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-[#F2F7FA]/60 px-3.5 py-2.5 text-xs font-semibold text-[#0B2239] cursor-pointer hover:border-[#167D8D]/40 hover:bg-white transition-all"
                  >
                    <span>{label}</span>
                    <input type="checkbox" className="h-4 w-4 accent-[#167D8D]" {...register(field)} />
                  </label>
                ))}
              </div>
            </div>

            <Alert tone="info">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#167D8D]" /> AirPilot AI never diagnoses medical conditions and stores only minimal household preferences.
              </span>
            </Alert>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => navigate('/dashboard')}>
                Skip for now
              </Button>
              <Button type="submit" disabled={updateProfile.isPending}>
                <CheckCircle2 className="h-4 w-4" />
                {updateProfile.isPending ? 'Saving...' : 'Save & Open Dashboard'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
