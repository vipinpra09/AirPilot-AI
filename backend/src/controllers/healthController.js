import { env } from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(req, res) {
  return sendSuccess(res, {
    status: 'ok',
    service: 'airpilot-ai-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    integrations: {
      supabaseConfigured: env.isSupabaseConfigured,
      geminiConfigured: env.isGeminiConfigured,
      openAqConfigured: env.isOpenAqConfigured,
      openMeteoEnabled: true,
    },
  });
}
