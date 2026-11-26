import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Trash2, Users } from 'lucide-react';
import {
  useAddFamilyMember,
  useDeleteFamilyMember,
  useProfile,
  useUpdateProfile,
} from '../hooks/useProfile';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';

export default function FamilyProfilesPage() {
  const profileQuery = useProfile();
  const updateProfile = useUpdateProfile();
  const addMember = useAddFamilyMember();
  const deleteMember = useDeleteFamilyMember();
  const [savedNotice, setSavedNotice] = useState(null);
  const [errorNotice, setErrorNotice] = useState(null);

  const memberForm = useForm({
    defaultValues: {
      display_label: '',
      age_group: 'adult',
      activity_level: 'moderate',
      commute_mode: 'school_or_transit',
      sensitivity_notes: '',
    },
  });

  if (profileQuery.isLoading) return <LoadingState message="Loading household profile..." />;
  if (profileQuery.isError) return <ErrorState message={profileQuery.error?.message} onRetry={() => profileQuery.refetch()} />;

  const profile = profileQuery.data?.profile || {};
  const members = profileQuery.data?.familyMembers || [];

  const handleToggle = async (field, value) => {
    setSavedNotice(null);
    setErrorNotice(null);
    try {
      await updateProfile.mutateAsync({ [field]: value });
      setSavedNotice('Household preferences updated.');
    } catch (err) {
      setErrorNotice(err.message || 'Unable to update household preferences.');
    }
  };

  const onAddMember = async (values) => {
    setSavedNotice(null);
    setErrorNotice(null);
    try {
      await addMember.mutateAsync(values);
      memberForm.reset();
      setSavedNotice('Household member profile added.');
    } catch (err) {
      setErrorNotice(err.message || 'Unable to add family member.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personalization"
        title="Family & Household Profiles"
        subtitle="Configure household exposure factors to personalize daily plans without storing sensitive medical records."
      />

      <Alert tone="info">
        AirPilot AI uses general household characteristics (such as children, older adults, or outdoor work) solely to
        tighten exposure guidance. We never diagnose medical conditions.
      </Alert>

      {savedNotice && <Alert tone="success">{savedNotice}</Alert>}
      {errorNotice && <Alert tone="error">{errorNotice}</Alert>}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle>Household Sensitivity & Equipment</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-sm">
            {[
              ['has_children', 'Children in household'],
              ['has_older_adults', 'Older adults (65+) in household'],
              ['has_outdoor_workers', 'Outdoor workers in household'],
              ['has_hepa_purifier', 'HEPA air purifier available indoors'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-[#F2F7FA]/50 p-3.5 cursor-pointer hover:border-[#167D8D]/40 hover:bg-white transition-all">
                <span className="font-semibold text-[#0B2239]">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(profile[key])}
                  onChange={(e) => handleToggle(key, e.target.checked)}
                  className="h-4 w-4 accent-[#167D8D]"
                />
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#167D8D]" />
              Add Household Member
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={memberForm.handleSubmit(onAddMember)} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Display Label (Nickname)</label>
                <Input placeholder="e.g., Schoolchild, Grandmother" required {...memberForm.register('display_label')} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Age Group</label>
                  <Select {...memberForm.register('age_group')}>
                    <option value="child">Child</option>
                    <option value="teen">Teen</option>
                    <option value="adult">Adult</option>
                    <option value="older_adult">Older Adult</option>
                  </Select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Activity Level</label>
                  <Select {...memberForm.register('activity_level')}>
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                    <option value="outdoor_worker">Outdoor Worker</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Environmental Preference Note (Optional)</label>
                <Input placeholder="e.g., Prefers morning indoor play during smog" {...memberForm.register('sensitivity_notes')} />
              </div>

              <Button type="submit" disabled={addMember.isPending}>
                {addMember.isPending ? 'Adding...' : 'Add Member'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#167D8D]" />
            Configured Members ({members.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <p className="text-sm text-slate-500">No individual member profiles added yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <div key={m.id} className="rounded-2xl border border-slate-200/90 bg-[#F2F7FA]/60 p-4 flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <p className="font-bold text-[#0B2239] text-sm">{m.display_label}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="teal">{m.age_group.replace('_', ' ')}</Badge>
                      <Badge tone="neutral">{m.activity_level.replace('_', ' ')}</Badge>
                    </div>
                    {m.sensitivity_notes && <p className="text-xs text-slate-500 pt-1">{m.sensitivity_notes}</p>}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${m.display_label}`}
                    onClick={() => deleteMember.mutate(m.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
