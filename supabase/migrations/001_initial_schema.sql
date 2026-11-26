-- ==============================================================================
-- AirPilot AI — Initial PostgreSQL Schema Migration (No Supabase Auth)
-- Migration: 001_initial_schema.sql
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Locations (Shared normalized geographic locations / stations)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  city TEXT CHECK (char_length(city) <= 120),
  state TEXT CHECK (char_length(state) <= 120),
  country TEXT NOT NULL DEFAULT 'Unknown' CHECK (char_length(country) <= 120),
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  timezone TEXT DEFAULT 'auto',
  provider TEXT NOT NULL DEFAULT 'open-meteo',
  external_location_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (latitude, longitude, provider)
);

CREATE INDEX IF NOT EXISTS idx_locations_coords ON public.locations (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_locations_name ON public.locations (name);

CREATE TRIGGER trg_locations_updated_at
  BEFORE UPDATE ON public.locations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. User Profiles (Scoped by anonymous workspace/client UUID)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  full_name TEXT CHECK (char_length(full_name) <= 120),
  preferred_location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  preferred_location_name TEXT CHECK (char_length(preferred_location_name) <= 200),
  preferred_latitude DOUBLE PRECISION CHECK (preferred_latitude IS NULL OR preferred_latitude BETWEEN -90 AND 90),
  preferred_longitude DOUBLE PRECISION CHECK (preferred_longitude IS NULL OR preferred_longitude BETWEEN -180 AND 180),
  household_size INTEGER NOT NULL DEFAULT 1 CHECK (household_size BETWEEN 1 AND 30),
  has_children BOOLEAN NOT NULL DEFAULT FALSE,
  has_older_adults BOOLEAN NOT NULL DEFAULT FALSE,
  has_outdoor_workers BOOLEAN NOT NULL DEFAULT FALSE,
  exercise_habit TEXT NOT NULL DEFAULT 'moderate'
    CHECK (exercise_habit IN ('sedentary', 'light', 'moderate', 'vigorous', 'outdoor_athlete')),
  preferred_commute TEXT NOT NULL DEFAULT 'public_transit'
    CHECK (preferred_commute IN ('walk', 'cycle', 'public_transit', 'carpool', 'petrol_car', 'diesel_car', 'ev', 'two_wheeler', 'remote')),
  has_hepa_purifier BOOLEAN NOT NULL DEFAULT FALSE,
  purifier_count INTEGER NOT NULL DEFAULT 0 CHECK (purifier_count BETWEEN 0 AND 20),
  environmental_sensitivities TEXT[] NOT NULL DEFAULT '{}',
  daily_schedule JSONB NOT NULL DEFAULT '{"morningWindow":"06:30-09:00","commuteOut":"08:30","commuteReturn":"18:30","exerciseWindow":"07:00"}'::jsonb,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  aqi_standard_preference TEXT NOT NULL DEFAULT 'CPCB_INDIA' CHECK (aqi_standard_preference IN ('CPCB_INDIA')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles (user_id);

CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Family Members (Household profiles without medical diagnosis storage)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.family_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  display_label TEXT NOT NULL CHECK (char_length(display_label) BETWEEN 1 AND 80),
  age_group TEXT NOT NULL CHECK (age_group IN ('child', 'teen', 'adult', 'older_adult')),
  activity_level TEXT NOT NULL DEFAULT 'moderate' CHECK (activity_level IN ('low', 'moderate', 'high', 'outdoor_worker')),
  commute_mode TEXT NOT NULL DEFAULT 'school_or_transit'
    CHECK (commute_mode IN ('home', 'walk', 'cycle', 'public_transit', 'carpool', 'private_vehicle', 'school_or_transit')),
  sensitivity_notes TEXT CHECK (char_length(sensitivity_notes) <= 240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON public.family_members (user_id);

CREATE TRIGGER trg_family_members_updated_at
  BEFORE UPDATE ON public.family_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Air Quality Readings (Normalized environmental observations & snapshots)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.air_quality_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  aqi_standard TEXT NOT NULL DEFAULT 'CPCB_INDIA',
  aqi_value INTEGER CHECK (aqi_value IS NULL OR (aqi_value >= 0 AND aqi_value <= 1000)),
  aqi_category TEXT,
  dominant_pollutant TEXT,
  pm25 DOUBLE PRECISION CHECK (pm25 IS NULL OR pm25 >= 0),
  pm10 DOUBLE PRECISION CHECK (pm10 IS NULL OR pm10 >= 0),
  no2 DOUBLE PRECISION CHECK (no2 IS NULL OR no2 >= 0),
  so2 DOUBLE PRECISION CHECK (so2 IS NULL OR so2 >= 0),
  co DOUBLE PRECISION CHECK (co IS NULL OR co >= 0),
  o3 DOUBLE PRECISION CHECK (o3 IS NULL OR o3 >= 0),
  data_type TEXT NOT NULL DEFAULT 'measured' CHECK (data_type IN ('measured', 'modeled_forecast', 'fallback_modeled')),
  source_name TEXT NOT NULL,
  measured_at TIMESTAMPTZ NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aq_readings_coords_time ON public.air_quality_readings (latitude, longitude, measured_at DESC);
CREATE INDEX IF NOT EXISTS idx_aq_readings_location_id ON public.air_quality_readings (location_id, measured_at DESC);

-- ------------------------------------------------------------------------------
-- 5. Weather Readings
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weather_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  temperature_c DOUBLE PRECISION,
  humidity_pct DOUBLE PRECISION CHECK (humidity_pct IS NULL OR (humidity_pct BETWEEN 0 AND 100)),
  wind_speed_kmh DOUBLE PRECISION CHECK (wind_speed_kmh IS NULL OR wind_speed_kmh >= 0),
  wind_direction_deg DOUBLE PRECISION CHECK (wind_direction_deg IS NULL OR (wind_direction_deg BETWEEN 0 AND 360)),
  source_name TEXT NOT NULL DEFAULT 'open-meteo',
  observed_at TIMESTAMPTZ NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weather_coords_time ON public.weather_readings (latitude, longitude, observed_at DESC);

-- ------------------------------------------------------------------------------
-- 6. Conversations & Messages (Ask AirPilot AI Chatbot)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'New AirPilot Conversation' CHECK (char_length(title) BETWEEN 1 AND 160),
  location_name TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON public.conversations (user_id, last_message_at DESC);

CREATE TRIGGER trg_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 12000),
  structured_response JSONB,
  environmental_context JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages (conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON public.messages (user_id);

-- ------------------------------------------------------------------------------
-- 7. Daily Plans & Recommendations
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  plan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  location_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  aqi_snapshot INTEGER,
  aqi_category TEXT,
  generation_mode TEXT NOT NULL DEFAULT 'gemini' CHECK (generation_mode IN ('gemini', 'deterministic_fallback')),
  summary TEXT NOT NULL,
  plan_payload JSONB NOT NULL,
  environmental_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_daily_plans_user_date ON public.daily_plans (user_id, plan_date DESC, created_at DESC);

CREATE TRIGGER trg_daily_plans_updated_at
  BEFORE UPDATE ON public.daily_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_plan_id UUID REFERENCES public.daily_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  time_block TEXT NOT NULL CHECK (time_block IN ('morning', 'afternoon', 'evening', 'night', 'indoor', 'outdoor', 'sustainable')),
  what_to_do TEXT NOT NULL,
  why_recommended TEXT NOT NULL,
  expected_benefit TEXT NOT NULL,
  benefit_domain TEXT NOT NULL CHECK (benefit_domain IN ('personal_exposure', 'environmental_emissions', 'both')),
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON public.recommendations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recommendations_plan_id ON public.recommendations (daily_plan_id);

-- ------------------------------------------------------------------------------
-- 8. User Actions & Impact Records (Separate Personal Exposure vs Emissions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN (
      'public_transit_commute',
      'carpool_commute',
      'cycling_commute',
      'walking_commute',
      'ev_commute',
      'work_from_home',
      'hepa_purifier_schedule',
      'window_ventilation_timing',
      'n95_mask_protection',
      'clean_cooking_ventilation',
      'avoid_waste_burning'
    )
  ),
  benefit_domain TEXT NOT NULL CHECK (benefit_domain IN ('personal_exposure', 'environmental_emissions')),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  distance_km DOUBLE PRECISION DEFAULT 0 CHECK (distance_km >= 0 AND distance_km <= 2000),
  replaced_mode TEXT CHECK (replaced_mode IS NULL OR replaced_mode IN ('petrol_car', 'diesel_car', 'two_wheeler', 'none')),
  co2e_avoided_kg DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (co2e_avoided_kg >= 0),
  exposure_notes TEXT CHECK (char_length(exposure_notes) <= 500),
  assumptions JSONB NOT NULL DEFAULT '{}'::jsonb,
  performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_actions_user_time ON public.user_actions (user_id, performed_at DESC);

CREATE TABLE IF NOT EXISTS public.impact_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  action_id UUID REFERENCES public.user_actions(id) ON DELETE CASCADE,
  period_date DATE NOT NULL DEFAULT CURRENT_DATE,
  co2e_avoided_kg DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (co2e_avoided_kg >= 0),
  emission_actions_count INTEGER NOT NULL DEFAULT 0 CHECK (emission_actions_count >= 0),
  exposure_actions_count INTEGER NOT NULL DEFAULT 0 CHECK (exposure_actions_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_impact_records_user_date ON public.impact_records (user_id, period_date DESC);

-- ------------------------------------------------------------------------------
-- 9. Community Reports (User-reported observations, distinct from official AQI)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  author_display_name TEXT NOT NULL DEFAULT 'Community Member' CHECK (char_length(author_display_name) BETWEEN 1 AND 80),
  is_anonymous BOOLEAN NOT NULL DEFAULT TRUE,
  category TEXT NOT NULL CHECK (
    category IN ('smoke_haze', 'waste_burning', 'construction_dust', 'traffic_congestion', 'industrial_odor', 'clean_air_zone', 'other')
  ),
  severity TEXT NOT NULL DEFAULT 'moderate' CHECK (severity IN ('low', 'moderate', 'high', 'critical')),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 5 AND 1200),
  location_name TEXT NOT NULL CHECK (char_length(location_name) BETWEEN 2 AND 200),
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  image_url TEXT,
  moderation_status TEXT NOT NULL DEFAULT 'published' CHECK (moderation_status IN ('published', 'flagged', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_reports_created ON public.community_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_reports_coords ON public.community_reports (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_community_reports_user ON public.community_reports (user_id);

CREATE TRIGGER trg_community_reports_updated_at
  BEFORE UPDATE ON public.community_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
