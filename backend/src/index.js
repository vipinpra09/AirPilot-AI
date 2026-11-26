import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info('AirPilot AI backend listening', {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    supabaseConfigured: env.isSupabaseConfigured,
    geminiConfigured: env.isGeminiConfigured,
    openAqConfigured: env.isOpenAqConfigured,
  });
});

function shutdown(signal) {
  logger.info('Graceful shutdown initiated', { signal });
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
