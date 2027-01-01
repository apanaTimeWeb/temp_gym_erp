// Ambient host contracts required by the isolated feature ZIP guarantee.
// Kept 1:1 with host src/lib/* and src/components/ui/* public signatures.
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
    statusCode?: number;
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
  export interface ApiFetchSchemaLike {
    safeParse(value: unknown): { success: boolean; data?: unknown };
  }
  export interface ApiFetchOptions extends RequestInit {
    dataSchema?: ApiFetchSchemaLike;
    responseSchema?: ApiFetchSchemaLike;
    schema?: ApiFetchSchemaLike;
  }
  export function apiFetch<T = unknown>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getUser(): { name?: string; email?: string; role?: string; avatar?: string; id?: string } | null;
  export function getVerifiedSessionUser(
    signal?: AbortSignal,
  ): Promise<{ name?: string; email?: string; role?: string; avatar?: string; id?: string } | null>;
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

declare module '@/lib/socket' {
  export const socketService: {
    subscribe: <T>(event: string, callback: (data: T) => void) => () => void;
    emit: (event: string, payload: unknown) => void;
  };
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/toast' {
  export interface AppToastOptions {
    id?: string | number;
    [key: string]: unknown;
  }
  export const toast: {
    success: (message: string, options?: AppToastOptions) => string | number;
    error: (message: string, options?: AppToastOptions) => string | number;
    warning: (message: string, options?: AppToastOptions) => string | number;
    info: (message: string, options?: AppToastOptions) => string | number;
    loading: (message: string, options?: AppToastOptions) => string | number;
    message: (message: string, options?: AppToastOptions) => string | number;
    dismiss: (id?: string | number) => string | number;
  };
  export default toast;
}

declare module '@/components/ui/Feedback/ConfirmProvider' {
  import type React from 'react';
  export const ConfirmProvider: React.FC<React.PropsWithChildren>;
  export interface ConfirmOptions {
    title: string;
    message: string;
    type?: 'danger' | 'warning' | 'info' | 'default';
    confirmText?: string;
    cancelText?: string;
  }
  export interface ConfirmContextValue {
    confirm: (options: ConfirmOptions) => Promise<boolean>;
  }
  export function useConfirm(): ConfirmContextValue;
}

declare module '@/lib/usePermissions' {
  export interface UserSessionData {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    permissions?: string[];
    tenantId?: string;
    branchId?: string;
  }
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
}
