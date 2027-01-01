// Ambient host contracts required by the isolated feature ZIP guarantee.
// Kept 1:1 with host src/lib/* and approved infra signatures (6/7 core stubs; standard UI primitives noted in features.md Section 18).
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
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export interface ApiFetchSchemaLike {
    safeParse(value: unknown): { success: true; data: unknown } | { success: false; error?: unknown };
  }
  export interface ApiFetchOptions extends RequestInit {
    dataSchema?: ApiFetchSchemaLike;
    responseSchema?: ApiFetchSchemaLike;
    schema?: ApiFetchSchemaLike;
  }
  export interface VerifiedSessionUser {
    id: string;
    name: string;
    email: string;
    role: string;
    tenantId?: string;
  }
  export function apiFetch<T = unknown>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<VerifiedSessionUser | null>;
  export function getUser(): { name?: string; email?: string; role?: string; avatar?: string; id?: string; tenantId?: string } | null;
  export function logout(): Promise<void>;
}

declare module '@/lib/usePermissions' {
  export interface UserSessionData {
    id: string;
    name: string;
    email: string;
    role: string;
    tenantId?: string;
  }
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
}

declare module '@/lib/logger' {
  export const logger: {
    info: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    warn: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
}

declare module '@/components/ui/Feedback/ConfirmProvider' {
  export const ConfirmProvider: import('react').ComponentType<import('react').PropsWithChildren>;
  export interface ConfirmOptions {
    title: string;
    message: string;
    type?: 'default' | 'warning' | 'danger' | 'info' | 'success';
    confirmText?: string;
    cancelText?: string;
  }
  export function useConfirm(): { confirm: (options: ConfirmOptions) => Promise<boolean> };
}

declare module '@/components/ui/SearchableDropdown' {
  import type React from 'react';
  export interface SearchableDropdownOption<T extends string | number = string> {
    label: string;
    value: T;
    disabled?: boolean;
  }
  export type SearchableDropdownProps<T extends string | number = string> = Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> & {
    options: readonly SearchableDropdownOption<T>[];
    value?: T;
    onChange: (value: T) => void;
    placeholder?: string;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-invalid'?: boolean | 'true' | 'false';
    'aria-describedby'?: string;
    'data-testid'?: string;
  };
  export function SearchableDropdown<T extends string | number = string>(props: SearchableDropdownProps<T>): React.ReactElement | null;
}

declare module '@/lib/toast' {
  export interface AppToastOptions {
    id?: string | number;
    description?: string;
    duration?: number;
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
