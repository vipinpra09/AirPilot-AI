import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

let supabaseClient = null;

/**
 * Optional server-side Supabase PostgreSQL/Storage client.
 * Returns null when SUPABASE_URL is not configured, allowing repositories to
 * fall back cleanly to the in-memory workspace store.
 */
export function getSupabaseClient() {
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY;
  if (!env.SUPABASE_URL || !key) return null;

  if (!supabaseClient) {
    supabaseClient = createClient(env.SUPABASE_URL, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return supabaseClient;
}

export function getServerCacheSupabaseClient() {
  return getSupabaseClient();
}
