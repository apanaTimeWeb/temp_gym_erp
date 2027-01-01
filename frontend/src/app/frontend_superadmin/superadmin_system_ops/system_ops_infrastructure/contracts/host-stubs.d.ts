// Ambient declarations for host-only dependencies used by the standalone System Ops infrastructure slice.
// Kept 1:1 with host src/lib/* and approved infra signatures (7/7 core stubs; Tooltip/ProgressBar documented outside stub budget).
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

declare module '@/lib/display_value' {
  export function displayValue(value: unknown, fallback?: string): string;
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

declare module '@/hooks/useUrlState' {
  export function useUrlState(): {
    getParam: (key: string, fallback?: string) => string;
    setParam: (key: string, value: string) => void;
    setParams: (updates: Record<string, string>) => void;
  };
  export default useUrlState;
}

declare module '@/components/ui/SearchableDropdown' {
  import type React from 'react';
  export interface SearchableDropdownOption<T extends string | number = string> {
    label: string;
    value: T;
    description?: string;
    disabled?: boolean;
    badge?: string;
  }
  export type SearchableDropdownProps<T extends string | number = string> = Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> & {
    options: readonly SearchableDropdownOption<T>[];
    value?: T;
    onChange: (value: T) => void;
    placeholder?: string;
    triggerId?: string;
    disabled?: boolean;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    'aria-invalid'?: boolean | 'true' | 'false';
    'aria-describedby'?: string;
    'data-testid'?: string;
    className?: string;
  };
  export function SearchableDropdown<T extends string | number = string>(props: SearchableDropdownProps<T>): React.ReactElement | null;
}
