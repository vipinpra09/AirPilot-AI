import { logger } from '../config/logger.js';
import { env } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'APP_ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl.split('?')[0]} not found.`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, {
      statusCode: 400,
      code: 'FILE_TOO_LARGE',
      message: 'Uploaded image exceeds the 5 MB size limit.',
    });
  }

  if (err?.code === 'INVALID_FILE_TYPE') {
    return sendError(res, {
      statusCode: 400,
      code: 'INVALID_FILE_TYPE',
      message: 'Only JPEG, PNG, and WebP images are permitted.',
    });
  }

  const statusCode = err?.statusCode || err?.status || 500;
  const code = err?.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');

  logger.error('Request error handled', {
    method: req.method,
    path: req.originalUrl.split('?')[0],
    statusCode,
    code,
    error: err,
  });

  // Never leak raw internal stack traces or database errors to clients in production
  const safeMessage =
    statusCode >= 500 && env.NODE_ENV === 'production'
      ? 'An internal server error occurred. Please try again later.'
      : err?.message || 'An error occurred.';

  return sendError(res, {
    statusCode,
    code,
    message: safeMessage,
    details: statusCode < 500 ? err?.details : undefined,
  });
}
