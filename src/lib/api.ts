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

import { handleMockApiRequest } from "@/lib/mockApiHandler";

export type ApiFetchOptions = RequestInit & {
  dataSchema?: { safeParse: (data: unknown) => { success: boolean; data?: any; error?: any } };
  responseSchema?: { safeParse: (data: unknown) => { success: boolean; data?: any; error?: any } };
  schema?: { safeParse: (data: unknown) => { success: boolean; data?: any; error?: any } };
};

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<ApiResponse<T>> {
  // RULE: production must never serve mock data. The development fixture layer is enabled
  // only under an explicit development runtime; test runs already bypass it so MSW can intercept.
  if (process.env.NODE_ENV === 'development') {
    const mock = handleMockApiRequest(endpoint, options);
    if (mock) {
      if (options.dataSchema && typeof options.dataSchema.safeParse === 'function' && 'data' in mock && mock.data !== null && mock.data !== undefined) {
        const parsed = options.dataSchema.safeParse(mock.data);
        if (parsed.success) {
          (mock as any).data = parsed.data;
        }
      }
      return mock as ApiResponse<T>;
    }
  }

  const defaultHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const incomingHeaders: Record<string, string> = {};
  if (typeof Headers !== "undefined" && options.headers instanceof Headers) {
    options.headers.forEach((value, key) => {
      incomingHeaders[key] = value;
    });
  } else if (Array.isArray(options.headers)) {
    for (const [key, value] of options.headers) {
      incomingHeaders[key] = value;
    }
  } else if (options.headers && typeof options.headers === "object") {
    Object.assign(incomingHeaders, options.headers);
  }

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...incomingHeaders,
    },
  };

  const requestId =
    (typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `req_${Date.now()}`);

  try {
    const resolvedUrl = endpoint.startsWith("http")
      ? endpoint
      : typeof window !== "undefined" && window.location.origin && window.location.origin !== "null"
        ? new URL(endpoint, window.location.origin).toString()
        : `http://localhost:3000${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
    const response = await fetch(resolvedUrl, config);
    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      if (!response.ok) {
        const failure: ApiFailure & { status: number; ok: boolean; json: () => Promise<unknown>; text: () => Promise<string> } = {
          success: false,
          message: `HTTP error ${response.status}: ${response.statusText}`,
          data: null,
          errorCode: `HTTP_${response.status}`,
          statusCode: response.status,
          requestId,
          status: response.status,
          ok: response.ok,
          json: async () => failure,
          text: async () => JSON.stringify(failure),
        };
        return failure;
      }
      const rawText = await response.text();
      let parsedJson: unknown = null;
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        parsedJson = rawText;
      }
      const success: ApiSuccess<T> & { status: number; ok: boolean; json: () => Promise<unknown>; text: () => Promise<string> } = {
        success: true,
        message: "OK",
        data: (parsedJson !== null ? parsedJson : rawText) as unknown as T,
        requestId,
        status: response.status,
        ok: response.ok,
        json: async () => parsedJson,
        text: async () => rawText,
      };
      return success;
    }

    const json = await response.json();

    if (!response.ok || json.success === false) {
      const failure: ApiFailure & { status: number; ok: boolean; json: () => Promise<unknown>; text: () => Promise<string> } = {
        success: false,
        message: json.message || "An error occurred during the request.",
        data: null,
        error: json.error,
        errorCode: json.errorCode || `ERR_${response.status}`,
        statusCode: response.status,
        requestId: json.requestId || requestId,
        validationErrors: json.validationErrors,
        status: response.status,
        ok: false,
        json: async () => json,
        text: async () => JSON.stringify(json),
      };
      return failure;
    }

    const success: ApiSuccess<T> & { status: number; ok: boolean; json: () => Promise<unknown>; text: () => Promise<string> } = {
      success: true,
      message: json.message || "Success",
      data: json.data !== undefined ? json.data : json,
      meta: json.meta,
      requestId: json.requestId || requestId,
      status: response.status,
      ok: true,
      json: async () => json,
      text: async () => JSON.stringify(json),
    };
    if (options.dataSchema && typeof options.dataSchema.safeParse === 'function' && success.data !== null && success.data !== undefined) {
      const parsed = options.dataSchema.safeParse(success.data);
      if (parsed.success) {
        success.data = parsed.data;
      }
    }
    if (options.responseSchema && typeof options.responseSchema.safeParse === 'function') {
      const parsed = options.responseSchema.safeParse(json);
      if (parsed.success && parsed.data?.data !== undefined) {
        success.data = parsed.data.data;
      }
    }
    return success;
  } catch (error) {
    const networkFailure: ApiFailure & { status: number; ok: boolean; json: () => Promise<unknown>; text: () => Promise<string> } = {
      success: false,
      message: error instanceof Error ? error.message : "Network failure occurred",
      data: null,
      errorCode: "NETWORK_ERROR",
      statusCode: 0,
      requestId,
      status: 0,
      ok: false,
      json: async () => networkFailure,
      text: async () => JSON.stringify(networkFailure),
    };
    return networkFailure;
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

export function logout(): void {
  if (typeof document !== "undefined") {
    document.cookie = "gymsmart_token=; path=/; max-age=0";
    document.cookie = "gymsmart_user=; path=/; max-age=0";
    document.cookie = "gymsmart_refresh_token=; path=/; max-age=0";
    try {
      localStorage.removeItem("gymsmart_user");
      localStorage.removeItem("gymsmart_token");
    } catch {
      // Ignore storage error
    }
    window.location.href = "/frontend_auth/auth_login/login_credentials_and_demo_access";
  }
}
