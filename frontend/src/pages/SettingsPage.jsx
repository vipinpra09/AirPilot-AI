import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { KeyRound, MapPin, Save } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { useProfile, useUpdateProfile } from '../hooks/useProfile';
import { getClientId } from '../lib/apiClient';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';

export default function SettingsPage() {
  const { location } = useLocationContext();
  const profileQuery = useProfile();
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const { register, handleSubmit, reset } = useForm();
  const workspaceId = getClientId();

  useEffect(() => {
    if (profileQuery.data?.profile) {
      const p = profileQuery.data.profile;
      reset({
        full_name: p.full_name || '',
        household_size: p.household_size || 1,
        exercise_habit: p.exercise_habit || 'moderate',
        preferred_commute: p.preferred_commute || 'public_transit',
        purifier_count: p.purifier_count || 0,
      });
    }
  }, [profileQuery.data, reset]);

  if (profileQuery.isLoading) return <LoadingState message="Loading household settings..." />;
  if (profileQuery.isError) return <ErrorState message={profileQuery.error?.message} onRetry={() => profileQuery.refetch()} />;

  const onSubmit = async (values) => {
    setSaved(false);
    setErrorMsg(null);
    try {
      await updateProfile.mutateAsync({
        ...values,
        household_size: Number(values.household_size),
        purifier_count: Number(values.purifier_count),
      });
      setSaved(true);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save settings.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        eyebrow="Workspace Configuration"
        title="Household Settings"
        subtitle="Customize your AirPilot AI household profile and preferences."
      />

      {saved && <Alert tone="success">Settings saved successfully.</Alert>}
      {errorMsg && <Alert tone="error">{errorMsg}</Alert>}

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Profile Preferences</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Household / Display Name</label>
              <Input {...register('full_name')} placeholder="AirPilot Household" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Household Size</label>
                <Input type="number" min={1} max={30} {...register('household_size')} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">HEPA Purifiers</label>
                <Input type="number" min={0} max={20} {...register('purifier_count')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Exercise Habit</label>
                <Select {...register('exercise_habit')}>
                  <option value="sedentary">Sedentary</option>
                  <option value="light">Light</option>
                  <option value="moderate">Moderate</option>
                  <option value="vigorous">Vigorous</option>
                  <option value="outdoor_athlete">Outdoor Athlete</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Preferred Commute</label>
                <Select {...register('preferred_commute')}>
                  <option value="public_transit">Public Transit</option>
                  <option value="carpool">Carpool</option>
                  <option value="walk">Walk</option>
                  <option value="cycle">Cycle</option>
                  <option value="ev">EV</option>
                  <option value="petrol_car">Petrol Car</option>
                  <option value="diesel_car">Diesel Car</option>
                  <option value="two_wheeler">Two-Wheeler</option>
                  <option value="remote">Remote</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={updateProfile.isPending}>
                <Save className="h-4 w-4" />
                {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-3.5">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">Open-Access Workspace Details</CardTitle>
            <Badge tone="teal">Browser Scoped</Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-2.5 text-xs text-slate-600">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F2F7FA]/80 px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 font-semibold text-[#0B2239]">
              <KeyRound className="h-3.5 w-3.5 text-[#167D8D]" /> Workspace ID
            </span>
            <code className="text-[11px] text-slate-600 font-mono">{workspaceId}</code>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F2F7FA]/80 px-3.5 py-2.5">
            <span className="inline-flex items-center gap-2 font-semibold text-[#0B2239]">
              <MapPin className="h-3.5 w-3.5 text-[#167D8D]" /> Active Location
            </span>
            <span className="font-medium text-[#0B2239]">{location?.name}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
