-- ==============================================================================
-- AirPilot AI — Database Access & Storage Configuration (Open-Access Mode)
-- Migration: 002_rls_policies_and_storage.sql
-- ==============================================================================
-- Note: Supabase Auth is not used. All database access is routed strictly through
-- the Express backend using server-side credentials and client-ID scoping.
-- Enabling RLS without anon policies prevents direct browser/PostgREST access.

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.air_quality_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weather_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.impact_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

-- Public read-only access for shared reference tables
CREATE POLICY "Locations are publicly readable"
  ON public.locations FOR SELECT
  USING (true);

CREATE POLICY "Air quality readings are publicly readable"
  ON public.air_quality_readings FOR SELECT
  USING (true);

CREATE POLICY "Weather readings are publicly readable"
  ON public.weather_readings FOR SELECT
  USING (true);

CREATE POLICY "Published community reports are readable"
  ON public.community_reports FOR SELECT
  USING (moderation_status = 'published');

-- Storage bucket for optional community report photos (managed via backend)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'community-reports',
  'community-reports',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read access for community report images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'community-reports');
