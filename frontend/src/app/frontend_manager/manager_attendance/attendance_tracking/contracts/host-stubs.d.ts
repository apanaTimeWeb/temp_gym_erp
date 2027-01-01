// Standalone-only ambient host contracts for this autonomous leaf (1:1 with host src/lib/* public signatures).
// These declarations are for isolated leaf compilation/tests only; integrate real host modules in production.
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
  export type SafeSchema = { safeParse(value: unknown): { success: boolean; data?: unknown } };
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
    warn: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
}

declare module '@/lib/socket' {
  export const socketService: {
    subscribe: <T>(event: string, callback: (data: T) => void) => () => void;
    emit: (event: string, payload: unknown) => void;
  };
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/usePermissions' {
  import type { UserProfile } from '@/lib/api';
  export type UserSessionData = UserProfile;
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
}

declare module '@/lib/toast' {
  export interface ToastOptions { id?: string; }
  export const toast: {
    success: (message: string, opts?: ToastOptions) => void;
    error: (message: string, opts?: ToastOptions) => void;
    info: (message: string, opts?: ToastOptions) => void;
  };
}

declare module '@/components/ui/*' {
  import type React from 'react';
  export type StubComponentProps = React.PropsWithChildren<{
    className?: string;
    disabled?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onClick?: (event: React.MouseEvent<HTMLElement>) => void;
    onChange?: (value: unknown) => void;
    [key: string]: unknown;
  }>;
  const Component: React.FC<StubComponentProps>;
  export default Component;
  export const Button: React.FC<StubComponentProps>;
  export const Dialog: React.FC<StubComponentProps>;
  export const Input: React.FC<StubComponentProps>;
  export const Card: React.FC<StubComponentProps>;
  export function useConfirm(): {
    confirm: (options: {
      title: string;
      message: string;
      confirmText?: string;
      cancelText?: string;
      type?: 'warning' | 'danger' | 'info';
    }) => Promise<boolean>;
  };
}
