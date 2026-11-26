/**
 * Consistent JSON response helpers for all /api/v1 endpoints.
 */
export function sendSuccess(res, data, statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    data,
    ...(meta ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'An unexpected error occurred', details = undefined }) {
  const payload = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
  return res.status(statusCode).json(payload);
}
