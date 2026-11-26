import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

  // Gemini AI (backend-only)
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(18000),

  // Optional Supabase PostgreSQL / Storage (backend-only)
  SUPABASE_URL: z.string().url().optional().or(z.literal('')).default(''),
  SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),

  // External Environmental APIs
  OPENAQ_API_KEY: z.string().optional().default(''),
  OPEN_METEO_AQ_URL: z.string().url().default('https://air-quality-api.open-meteo.com/v1/air-quality'),
  OPEN_METEO_WEATHER_URL: z.string().url().default('https://api.open-meteo.com/v1/forecast'),
  OPEN_METEO_GEOCODING_URL: z.string().url().default('https://geocoding-api.open-meteo.com/v1/search'),
  EXTERNAL_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(10000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

const raw = parsed.data;

export const env = {
  ...raw,
  corsOrigins: raw.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  isSupabaseConfigured: Boolean(raw.SUPABASE_URL && (raw.SUPABASE_SERVICE_ROLE_KEY || raw.SUPABASE_ANON_KEY)),
  isGeminiConfigured: Boolean(raw.GEMINI_API_KEY && raw.GEMINI_API_KEY !== 'your_google_gemini_api_key_here'),
  isOpenAqConfigured: Boolean(raw.OPENAQ_API_KEY && raw.OPENAQ_API_KEY !== 'your_openaq_v3_api_key_here'),
};
