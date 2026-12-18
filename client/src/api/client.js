import axios from 'axios';

/**
 * One axios instance for the whole app.
 * - baseURL: empty in development (Vite proxy), the API origin in production (VITE_API_URL).
 * - withCredentials: send the httpOnly auth cookie with every request.
 */
// Trailing slashes are stripped so "https://api.example.com/" doesn't become "...com//api".
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  withCredentials: true,
  timeout: 15000,
});

/** The error shape every page deals with, whatever went wrong. */
export class ApiRequestError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details ?? [];
  }

  /** Server validation details as { field: message }, for showing next to form inputs. */
  get fieldErrors() {
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

export function toApiRequestError(error) {
  if (error.response) {
    const body = error.response.data?.error ?? {};
    return new ApiRequestError({
      status: error.response.status,
      code: body.code ?? 'HTTP_ERROR',
      message: body.message ?? `Request failed (${error.response.status})`,
      details: body.details,
    });
  }
  if (error.code === 'ECONNABORTED') {
    return new ApiRequestError({ status: 0, code: 'TIMEOUT', message: 'The server took too long to respond' });
  }
  return new ApiRequestError({
    status: 0,
    code: 'NETWORK_ERROR',
    message: 'Cannot reach the server. Check your connection and try again.',
  });
}

// Set by the auth provider: called when a protected request comes back 401
// (expired or missing session), so the app can return to the login page.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Requests where a 401 is an expected answer, not an expired session.
const AUTH_PROBES = ['/auth/me', '/auth/login', '/auth/register'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiRequestError(error);
    const url = error.config?.url ?? '';
    if (apiError.status === 401 && onUnauthorized && !AUTH_PROBES.includes(url)) {
      onUnauthorized();
    }
    return Promise.reject(apiError);
  },
);
