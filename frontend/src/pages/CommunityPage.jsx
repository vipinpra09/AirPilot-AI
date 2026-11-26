import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, MessageSquareHeart, Trash2 } from 'lucide-react';
import { useLocationContext } from '../contexts/LocationContext';
import { apiRequest } from '../lib/apiClient';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { PageHeader } from '../components/layout/PageHeader';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Input, Select, Textarea } from '../components/ui/Input';

export default function CommunityPage() {
  const { location } = useLocationContext();
  const qc = useQueryClient();

  const [filterCategory, setFilterCategory] = useState('all');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('smoke_haze');
  const [severity, setSeverity] = useState('moderate');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const feedQuery = useQuery({
    queryKey: ['community', 'reports', filterCategory, location.name],
    queryFn: () =>
      apiRequest(
        `/community/reports?category=${encodeURIComponent(filterCategory)}&locationName=${encodeURIComponent(location.name)}&limit=20`
      ),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('category', category);
      fd.append('severity', severity);
      fd.append('title', title);
      fd.append('description', description);
      fd.append('location_name', location.name);
      fd.append('latitude', String(location.latitude));
      fd.append('longitude', String(location.longitude));
      fd.append('is_anonymous', String(isAnonymous));
      if (imageFile) {
        fd.append('image', imageFile);
      }
      return apiRequest('/community/reports', { method: 'POST', body: fd, isFormData: true });
    },
    onSuccess: () => {
      setTitle('');
      setDescription('');
      setImageFile(null);
      setSubmitError(null);
      qc.invalidateQueries({ queryKey: ['community'] });
    },
    onError: (err) => {
      setSubmitError(err.message || 'Unable to submit report.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiRequest(`/community/reports/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community'] }),
  });

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImageFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSubmitError('Only JPEG, PNG, or WebP images are permitted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Image must be 5 MB or smaller.');
      return;
    }
    setSubmitError(null);
    setImageFile(file);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Citizen Observations"
        title="Community Pollution Intelligence"
        subtitle="Share neighborhood observations like waste burning, construction dust, or smoke haze."
      />

      <Alert tone="warning" title="User-Submitted Observations Notice">
        {feedQuery.data?.disclaimer ||
          'Community reports reflect citizen observations and are NOT official CPCB or OpenAQ instrument measurements.'}
      </Alert>

      {/* AI Summary */}
      {feedQuery.data?.aiSummary && (
        <Card className="border-[#167D8D]/25">
          <CardContent className="p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0B2239]">Community Pattern Summary</p>
              <Badge tone="teal">
                {feedQuery.data.aiSummary.aiAvailable ? 'Gemini Summary' : 'Rule Summary'}
              </Badge>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{feedQuery.data.aiSummary.overview}</p>
            {Array.isArray(feedQuery.data.aiSummary.commonThemes) && feedQuery.data.aiSummary.commonThemes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {feedQuery.data.aiSummary.commonThemes.map((theme) => (
                  <Badge key={theme} tone="mint">{theme}</Badge>
                ))}
              </div>
            )}
            <p className="text-xs text-slate-500">{feedQuery.data.aiSummary.verificationNotice}</p>
          </CardContent>
        </Card>
      )}

      {/* Submit Observation Form */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2">
            <MessageSquareHeart className="h-4 w-4 text-[#167D8D]" />
            Report Local Observation ({location.name})
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {submitError && <Alert tone="error" className="mb-4">{submitError}</Alert>}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="smoke_haze">Smoke / Winter Haze</option>
                  <option value="waste_burning">Open Waste Burning</option>
                  <option value="construction_dust">Construction Dust</option>
                  <option value="traffic_congestion">Heavy Traffic Exhaust</option>
                  <option value="industrial_odor">Industrial Odor</option>
                  <option value="clean_air_zone">Clean Green Zone</option>
                  <option value="other">Other</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Perceived Severity</label>
                <Select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Optional Photo (max 5 MB)</label>
                <label className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-xs text-slate-600 cursor-pointer hover:border-[#167D8D]/40 hover:bg-slate-50 transition-colors">
                  <Camera className="h-4 w-4 text-[#167D8D] shrink-0" />
                  <span className="truncate">{imageFile ? imageFile.name : 'Choose JPEG/PNG/WebP'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileChange} />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Observation Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Roadside leaf burning near Sector 14"
                required
                minLength={3}
                maxLength={160}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Details</label>
              <Textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe visibility, duration, or nearby landmarks..."
                required
                minLength={5}
                maxLength={1200}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="accent-[#167D8D]"
                />
                Post anonymously (hide my name)
              </label>

              <Button type="submit" disabled={submitMutation.isPending}>
                {submitMutation.isPending ? 'Submitting...' : 'Post Observation'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Feed Filter & List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#0B2239]">Recent Community Observations</h2>
        <Select className="w-52" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="all">All Categories</option>
          <option value="smoke_haze">Smoke / Winter Haze</option>
          <option value="waste_burning">Open Waste Burning</option>
          <option value="construction_dust">Construction Dust</option>
          <option value="traffic_congestion">Traffic Exhaust</option>
          <option value="clean_air_zone">Clean Green Zone</option>
        </Select>
      </div>

      {feedQuery.isLoading ? (
        <LoadingState message="Loading neighborhood reports..." />
      ) : feedQuery.isError ? (
        <ErrorState message={feedQuery.error?.message} onRetry={() => feedQuery.refetch()} />
      ) : (feedQuery.data?.items || []).length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No Community Observations Yet"
          description="Be the first neighbor to log local haze, dust, traffic smoke, or a clean green zone."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {feedQuery.data.items.map((rep) => (
            <Card key={rep.id} interactive>
              <CardContent className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[#0B2239] text-sm">{rep.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {rep.authorDisplayName} • {rep.location_name} • {new Date(rep.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="neutral">{rep.category?.replace(/_/g, ' ')}</Badge>
                    <Badge tone={rep.severity === 'high' || rep.severity === 'critical' ? 'danger' : 'warning'}>
                      {rep.severity}
                    </Badge>
                    {rep.isOwner && (
                      <button
                        type="button"
                        aria-label="Delete report"
                        onClick={() => deleteMutation.mutate(rep.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{rep.description}</p>
                {rep.image_url && (
                  <img
                    src={rep.image_url}
                    alt={rep.title}
                    loading="lazy"
                    className="h-44 w-full rounded-xl object-cover border border-slate-200"
                  />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
