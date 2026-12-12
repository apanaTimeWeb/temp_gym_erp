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

export function getUser(): UserProfile | null {
  if (typeof window === "undefined") {
    return {
      id: "trainer_demo_user",
      name: "Michael Trainer",
      email: "trainer@smartgym360.com",
      role: "trainer",
    };
  }

  try {
    const match = document.cookie.match(/gymsmart_user=([^;]+)/);
    if (match) {
      return JSON.parse(decodeURIComponent(match[1]));
    }
    const local = localStorage.getItem("gymsmart_user");
    if (local) {
      return JSON.parse(local);
    }
  } catch {
    // Ignore parse error
  }

  if (window.location.pathname.startsWith("/frontend_superadmin")) {
    return {
      id: "superadmin_demo_user",
      name: "Alex Superadmin",
      email: "superadmin@smartgym360.com",
      role: "superadmin",
    };
  }

  if (window.location.pathname.startsWith("/frontend_admin")) {
    return {
      id: "admin_demo_user",
      name: "Sarah Admin",
      email: "admin@smartgym360.com",
      role: "admin",
    };
  }

  if (window.location.pathname.startsWith("/frontend_manager")) {
    return {
      id: "manager_demo_user",
      name: "David Manager",
      email: "manager@smartgym360.com",
      role: "manager",
    };
  }

  return {
    id: "trainer_demo_user",
    name: "Michael Trainer",
    email: "trainer@smartgym360.com",
    role: "trainer",
  };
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
