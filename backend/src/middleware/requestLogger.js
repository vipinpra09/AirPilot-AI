import { logger } from '../config/logger.js';

export function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    logger.info('HTTP request completed', {
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs,
      clientIdPresent: Boolean(req.headers['x-client-id']),
    });
  });
  next();
}
