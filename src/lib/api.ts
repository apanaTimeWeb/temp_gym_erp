/**
 * Canonical Global API Transport Layer
 * Adheres to the Universal API Envelope Contract (Rule 14 & Rule 31)
 */

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  requestId: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: Array<{ field: string; message: string }>;
}

export type ApiResponse<T> = (ApiSuccess<T> | ApiFailure) & {
  status?: number;
  ok?: boolean;
  json?: () => Promise<unknown>;
  text?: () => Promise<string>;
};

import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

import { env } from '@/config/env';
import { notifySessionInvalidated, notifyLogoutFailed } from '@/lib/session_events';

export type ValidationErrorItem = NonNullable<ApiFailure['validationErrors']>[number];

type SafeSchema = { safeParse(value: unknown): { success: boolean; data?: unknown } };
export type ApiFetchOptions = RequestInit & {
  dataSchema?: SafeSchema;
  responseSchema?: SafeSchema;
  schema?: SafeSchema;
};

const metaSchema = z.object({
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
  hasNextPage: z.boolean(),
  hasPrevPage: z.boolean(),
});

const envelopeSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), message: z.string(), data: z.unknown(),
    requestId: z.string().uuid(), meta: metaSchema.optional() }),
  z.object({ success: z.literal(false), message: z.string(), data: z.null(),
    requestId: z.string().uuid(), errorCode: z.string(), error: z.string().optional(),
    statusCode: z.number().int().min(StatusCodes.BAD_REQUEST).max(599),
    validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional() }),
]);

function requestIdentifier(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 15) | 64;
  bytes[8] = (bytes[8]! & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function withResponse<T>(body: ApiSuccess<T> | ApiFailure, status: number): ApiResponse<T> {
  return { ...body, status, ok: body.success, json: async () => body, text: async () => JSON.stringify(body) };
}

function failure(code: string, statusCode: number, requestId: string): ApiResponse<never> {
  return withResponse({ success: false, data: null, errorCode: code, statusCode, requestId,
    message: code === 'NETWORK_ERROR' ? 'Network request failed.' : 'The server response could not be processed.' }, statusCode);
}

function parseResponse<T>(payload: unknown, status: number, ok: boolean, options: ApiFetchOptions, requestId: string): ApiResponse<T> {
  const parsed = envelopeSchema.safeParse(payload);
  if (!parsed.success || !isRecord(payload) || !Object.prototype.hasOwnProperty.call(payload, 'data') ||
      parsed.data.success !== ok) {
    return failure('INVALID_API_ENVELOPE', ok ? StatusCodes.BAD_GATEWAY : status, requestId);
  }
  const body = parsed.data;
  if (!body.success) {
    if (body.statusCode !== status || (body.validationErrors && status !== StatusCodes.BAD_REQUEST)) {
      return failure('INVALID_API_ENVELOPE', status, requestId);
    }
    return withResponse<T>(body, status);
  }
  let data: unknown = body.data;
  if (options.responseSchema) {
    const result = options.responseSchema.safeParse(payload);
    if (!result.success) return failure('INVALID_API_RESPONSE_SCHEMA', StatusCodes.BAD_GATEWAY, body.requestId);
    if (isRecord(result.data) && Object.prototype.hasOwnProperty.call(result.data, 'data')) data = result.data.data;
  }
  if (options.dataSchema) {
    const result = options.dataSchema.safeParse(data);
    if (!result.success) return failure('INVALID_API_DATA_SCHEMA', StatusCodes.BAD_GATEWAY, body.requestId);
    data = result.data;
  }
  return withResponse<T>({ ...body, data: data as T }, status);
}

/** Validate the canonical envelope before data reaches business callers. Raw downloads use apiFetchRaw. */
export async function apiFetch<T = unknown>(endpoint: string, options: ApiFetchOptions = {}): Promise<ApiResponse<T>> {
  const requestId = requestIdentifier();
  try {
    const { dataSchema, responseSchema, schema, ...init } = options;
    // Only explicit local development fixtures. No authentication mock interception.
    if (process.env.NODE_ENV === 'development' && env.NEXT_PUBLIC_API_DEMO_MODE === 'true' &&
        !/(?:^|\/)auth(?:\/|$)/i.test(endpoint)) {
      const { handleMockApiRequest } = await import('@/lib/mockApiHandler');
      const mock = handleMockApiRequest(endpoint, init);
      if (mock) return parseResponse<T>(mock, mock.status ?? StatusCodes.OK, mock.success, options, requestId);
    }
    const headers = new Headers(init.headers);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (!headers.has('Content-Type') && typeof init.body === 'string') headers.set('Content-Type', 'application/json');
    const resolvedUrl = endpoint.startsWith('http') ? endpoint :
      typeof window !== 'undefined' && window.location.origin !== 'null'
        ? new URL(endpoint, window.location.origin).toString()
        : new URL(endpoint, env.NEXT_PUBLIC_API_URL).toString();
    const sameOrigin = typeof window !== 'undefined' && new URL(resolvedUrl).origin === window.location.origin;
    const response = await fetch(resolvedUrl, {
      ...init, headers, credentials: init.credentials ?? (sameOrigin ? 'include' : 'same-origin'),
      redirect: 'error',
    });
    if (sameOrigin && response.status === StatusCodes.UNAUTHORIZED) notifySessionInvalidated();
    if (!response.headers.get('content-type')?.includes('application/json')) {
      return failure('INVALID_API_CONTENT_TYPE', response.ok ? StatusCodes.BAD_GATEWAY : response.status, requestId);
    }
    let payload: unknown;
    try { payload = await response.json(); }
    catch { return failure('INVALID_API_JSON', response.ok ? StatusCodes.BAD_GATEWAY : response.status, requestId); }
    return parseResponse<T>(payload, response.status, response.ok, { dataSchema, responseSchema, schema }, requestId);
  } catch {
    return failure('NETWORK_ERROR', 0, requestId);
  }
}

export interface UserProfile {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  tenantId?: string;
  permissions?: string[];
}

/**
 * Legacy synchronous identity accessor. The verified Auth contract issues
 * HttpOnly cookies and requires a server-validated session response.
 * The status endpoint is asynchronous; this compatibility accessor cannot
 * resolve it synchronously. Migrate display consumers to usePermissions()
 * or getVerifiedSessionUser(). Never infer identity or permissions from URLs.
 */
export function getUser(): UserProfile | null {
  return null;
}

/**
 * Same-origin host session infrastructure endpoint, source-verified against
 * AuthUrlConfig.PROXY_API.TOKEN and its GET handler. No business endpoint
 * ownership, browser credential reads, or generic apiFetch mock fallback.
 */
const SESSION_STATUS_PATH = '/frontend_auth/auth/token' as const;
const SESSION_ROLES = ['SUPERADMIN', 'ADMIN', 'MANAGER', 'TRAINER'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Project only documented identity fields; the source schema has no grants. */
function parseSessionIdentity(payload: unknown): UserProfile | null {
  if (!isRecord(payload) || payload.success !== true ||
      typeof payload.message !== 'string' || typeof payload.requestId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.requestId) ||
      !isRecord(payload.data) || payload.data.authenticated !== true ||
      !isRecord(payload.data.user)) return null;
  const { id, name, email, role, tenantId } = payload.data.user;
  if (typeof id !== 'string' || !id.trim() ||
      typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof role !== 'string' || !SESSION_ROLES.some(value => value === role) ||
      (tenantId !== undefined && (typeof tenantId !== 'string' || !tenantId.trim()))) return null;
  return { id, name, email, role, ...(typeof tenantId === 'string' ? { tenantId } : {}) };
}

/** Fetch a fresh sanitized identity; never store session data in browser storage. */
export async function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null> {
  if (typeof window === 'undefined' || signal?.aborted) return null;
  try {
    const response = await fetch(SESSION_STATUS_PATH, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null;
    const payload: unknown = await response.json();
    return signal?.aborted ? null : parseSessionIdentity(payload);
  } catch {
    return null;
  }
}

// Existing Auth owner declares POST /frontend_auth/auth/logout and clears HttpOnly cookies.
// Keep the key across failed retries; successful termination resets the current intent.
const LOGOUT_PATH = '/frontend_auth/auth/logout';
const LOGIN_PATH = '/frontend_auth/auth_login/login_credentials_and_demo_access';
let logoutIntentKey: string | undefined;
let logoutInFlight: Promise<void> | undefined;

export function logout(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (logoutInFlight) return logoutInFlight;
  logoutIntentKey ??= requestIdentifier();
  notifySessionInvalidated();
  const key = logoutIntentKey;
  logoutInFlight = (async () => {
    const response = await apiFetch<null>(LOGOUT_PATH, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Idempotency-Key': key },
    });
    if (!response.success || response.data !== null) {
      notifyLogoutFailed();
      return;
    }
    logoutIntentKey = undefined;
    notifySessionInvalidated();
    window.location.assign(LOGIN_PATH);
  })().finally(() => { logoutInFlight = undefined; });
  return logoutInFlight;
}
