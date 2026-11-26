import { z } from 'zod';
import { getSupabaseClient } from '../config/supabase.js';

export const DEFAULT_CLIENT_ID = '00000000-0000-4000-8000-000000000001';

const uuidSchema = z.string().uuid();

/**
 * Attaches an open-access workspace/client identifier (from X-Client-Id header
 * or a deterministic default UUID) along with the optional database client.
 */
export function attachClientContext(req, _res, next) {
  const headerVal = req.headers['x-client-id'];
  const parsed = typeof headerVal === 'string' ? uuidSchema.safeParse(headerVal.trim()) : null;

  req.clientId = parsed?.success ? parsed.data : DEFAULT_CLIENT_ID;
  req.db = getSupabaseClient();
  next();
}
