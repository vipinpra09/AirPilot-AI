const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');
const CLIENT_ID_KEY = 'airpilot_client_id';
const FALLBACK_CLIENT_ID = '00000000-0000-4000-8000-000000000001';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Generates and persists an anonymous workspace UUID in localStorage so user
 * preferences, chat history, and impact logs stay scoped without requiring login.
 */
export function getClientId() {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : FALLBACK_CLIENT_ID;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return FALLBACK_CLIENT_ID;
  }
}

export async function apiRequest(path, { method = 'GET', body, isFormData = false, timeoutMs = 20000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = {
      'X-Client-Id': getClientId(),
    };
    if (body && !isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller.signal,
    });

    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.success) {
      const errObj = json?.error || {};
      throw new ApiError(
        errObj.message || `Request failed with HTTP ${res.status}`,
        res.status,
        errObj.code || 'API_ERROR',
        errObj.details
      );
    }

    return json.data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408, 'REQUEST_TIMEOUT');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
