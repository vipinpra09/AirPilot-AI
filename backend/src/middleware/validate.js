import { sendError } from '../utils/apiResponse.js';

/**
 * Express middleware factory for Zod validation of req.body, req.query, or req.params.
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return sendError(res, {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Invalid request parameters.',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    req[source] = parsed.data;
    return next();
  };
}
