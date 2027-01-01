/**
 * Ambient host contracts for isolated Superadmin leaf compilation.
 * Strictly 1:1 with real host src/lib/* and src/components/* signatures; zero raw `any`.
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

declare module '@/lib/logger' {
  export const logger: {
    info: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
}

// Host feedback provider contract, verified 1:1 against src/components/ui/Feedback/ConfirmProvider.tsx.
declare module '@/components/ui/Feedback/ConfirmProvider' {
  import type React from 'react';
  export interface ConfirmOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info' | 'default';
  }
  export interface ConfirmContextValue {
    confirm: (options: ConfirmOptions) => Promise<boolean>;
  }
  export const ConfirmContext: React.Context<ConfirmContextValue | undefined>;
  export function useConfirm(): ConfirmContextValue;
  export function ConfirmProvider(props: { children: React.ReactNode }): React.ReactElement;
}

// Host session lifecycle, verified 1:1 against src/lib/session_events.ts.
declare module '@/lib/session_events' {
  export function notifySessionInvalidated(): void;
  export function notifyLocalSessionInvalidated(): void;
  export function notifySessionSwitched(): void;
  export function subscribeSessionInvalidated(callback: () => void): () => void;
  export function notifyLogoutFailed(): void;
  export function subscribeLogoutFailed(callback: () => void): () => void;
}
