import { env } from './env.js';

const LEVEL_PRIORITY = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_PATTERN = /(api[-_]?key|token|authorization|password|secret|service[-_]?role|cookie)/i;

/**
 * Recursively redact sensitive values before emitting structured logs.
 * @param {unknown} value
 * @returns {unknown}
 */
export function redactSensitive(value) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('Bearer ')) return 'Bearer [REDACTED]';
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(redactSensitive);
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      ...(env.NODE_ENV !== 'production' ? { stack: value.stack } : {}),
    };
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitive(v);
      }
    }
    return out;
  }
  return value;
}

function writeLog(level, message, meta = {}) {
  const configuredPriority = LEVEL_PRIORITY[env.LOG_LEVEL] ?? LEVEL_PRIORITY.info;
  if (LEVEL_PRIORITY[level] < configuredPriority) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'airpilot-ai-backend',
    message,
    ...(meta && Object.keys(meta).length > 0 ? { meta: redactSensitive(meta) } : {}),
  };

  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  debug: (message, meta) => writeLog('debug', message, meta),
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta),
};
