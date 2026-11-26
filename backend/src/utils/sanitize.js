/**
 * Sanitization utilities to guard against XSS payloads and LLM prompt injection.
 */

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi,
  /disregard\s+(all\s+)?(previous|system)\s+prompts?/gi,
  /you\s+are\s+now\s+(in\s+)?developer\s+mode/gi,
  /reveal\s+(your\s+)?(system\s+prompt|api\s+key|secrets?)/gi,
  /<\s*\/?\s*(system|assistant|tool|function)\s*>/gi,
];

/**
 * Strip unsafe control characters and normalize whitespace for plain text fields.
 */
export function sanitizePlainText(input, maxLength = 2000) {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_REGEX, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Sanitize user input destined for Gemini prompts:
 * - Removes control characters and XML-like role tags
 * - Flags/neutralizes common prompt-injection attempts while preserving legitimate user intent
 */
export function sanitizeForPrompt(input, maxLength = 2000) {
  if (typeof input !== 'string') return { sanitized: '', flaggedInjection: false };
  let cleaned = input.replace(CONTROL_CHARS_REGEX, '').trim().slice(0, maxLength);
  let flaggedInjection = false;

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(cleaned)) {
      flaggedInjection = true;
      cleaned = cleaned.replace(pattern, '[filtered-directive]');
    }
  }

  return {
    sanitized: cleaned,
    flaggedInjection,
  };
}
