# AirPilot AI — Database Design & Persistence

Database Engine: **PostgreSQL (Optional, Backend-Only) + In-Memory Fallback Store**  
Migrations:
- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_rls_policies_and_storage.sql`

## Schema Overview

1. **`user_profiles`**: Household workspace profile keyed by `id` (UUID matching `X-Client-Id` or default workspace UUID), without `auth.users` dependencies.
2. **`family_members`**: Household member profiles (`child`, `teen`, `adult`, `older_adult`) referencing `user_id` without medical diagnosis storage.
3. **`locations`**: Normalized coordinate and provider records (`UNIQUE (latitude, longitude, provider)`).
4. **`air_quality_readings`** & **`weather_readings`**: Historical environmental snapshot tables indexed by `(latitude, longitude, measured_at DESC)`.
5. **`conversations`** & **`messages`**: Ask AirPilot chat threads and messages with `structured_response` and `environmental_context` JSONB metadata.
6. **`daily_plans`** & **`recommendations`**: Daily AI/deterministic routine plans indexed by `(user_id, plan_date DESC)`.
7. **`user_actions`** & **`impact_records`**: Separates `environmental_emissions` actions (`co2e_avoided_kg`) from `personal_exposure` actions.
8. **`community_reports`**: Neighborhood observations with moderation status and optional backend Storage image URL (`community-reports` bucket).

## Security & Workspace Isolation Model

- **Zero Direct Browser DB Access:** The frontend does not import `@supabase/supabase-js` or hold database credentials. All data flows through the Express API.
- **Row Level Security (Defense-in-Depth):** RLS is enabled on all 11 public tables in `002_rls_policies_and_storage.sql` without permissive public write policies, preventing unauthenticated direct PostgREST mutations.
- **Backend Workspace Scoping:** The Express API attaches `req.clientId` (validated UUID from `X-Client-Id`) and filters workspace-owned queries explicitly with `.eq('user_id', req.clientId)` (or `.eq('id', req.clientId)` on `user_profiles`).
- **In-Memory Fallback (`memoryStore.js`):** When `SUPABASE_URL` and server credentials are omitted, repositories automatically read/write from an isolated in-memory workspace store so all endpoints operate cleanly out-of-the-box.
- **Storage Bucket (`community-reports`):** Configured for `5 MB` max objects, allowed MIME types (`image/jpeg`, `image/png`, `image/webp`), and backend-managed uploads under `${clientId}/...`.
