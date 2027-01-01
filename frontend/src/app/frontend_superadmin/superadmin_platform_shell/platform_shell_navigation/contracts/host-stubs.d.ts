/**
 * Ambient host contracts for isolated Superadmin leaf compilation.
 * Strictly 1:1 with real host src/lib/* and src/components/* signatures; zero raw `any` and zero duplicate declarations.
 */
declare module '@/lib/api' {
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
  export type ValidationErrorItem = NonNullable<ApiFailure['validationErrors']>[number];
  export interface SafeSchema {
    safeParse(value: unknown): { success: boolean; data?: unknown };
  }
  export type ApiFetchOptions = RequestInit & {
    dataSchema?: SafeSchema;
    responseSchema?: SafeSchema;
    schema?: SafeSchema;
  };
  export interface UserProfile {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    permissions?: string[];
  }
  export function apiFetch<T = unknown>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getUser(): UserProfile | null;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null>;
  export function logout(): Promise<void>;
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/components/ThemeToggle' {
  import type React from 'react';
  export const ThemeToggle: React.ComponentType;
}

// Host session identity is async/reactive; capability checks remain fail-closed until verified server grants exist.
declare module '@/lib/usePermissions' {
  export interface UserSessionData {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    permissions?: string[];
  }
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
}
