// Ambient host contracts required by the isolated feature ZIP guarantee.
// Kept strictly 1:1 with host src/lib/* and src/components/ui/* public signatures (6/7 approved contracts).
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
    safeParse(value: unknown): { success: true; data: unknown } | { success: false; error: unknown };
  }
  export interface ApiFetchOptions extends RequestInit {
    dataSchema?: ApiFetchSchemaLike;
    responseSchema?: ApiFetchSchemaLike;
    schema?: ApiFetchSchemaLike;
  }
  export function apiFetch<T = unknown>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getUser(): { name?: string; email?: string; role?: string; avatar?: string; id?: string; tenantId?: string } | null;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<{ id: string; name: string; email: string; role: 'SUPERADMIN' | 'ADMIN' | 'MANAGER' | 'TRAINER'; tenantId?: string } | null>;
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

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/usePermissions' {
  export interface UserSessionData {
    id: string;
    name: string;
    email: string;
    role: 'SUPERADMIN' | 'ADMIN' | 'MANAGER' | 'TRAINER';
    tenantId?: string;
  }
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
}

declare module '@/components/ui/ChartConstants' {
  export const CHART_COLORS: {
    readonly DANGER: string;
    readonly WARNING: string;
    readonly PRIMARY: string;
    readonly INFO: string;
    readonly SUCCESS: string;
    readonly TEXT_SECONDARY: string;
    readonly WHITE: string;
    readonly BORDER: string;
  };
}

declare module '@/components/ui/SearchableDropdown' {
  import type React from 'react';
  export interface SearchableDropdownOption<T extends string | number = string> {
    label: string;
    value: T;
    disabled?: boolean;
  }
  export type SearchableDropdownProps<T extends string | number = string> = Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'onChange'
  > & {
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
  export function SearchableDropdown<T extends string | number = string>(
    props: SearchableDropdownProps<T>,
  ): React.ReactElement | null;
}

declare module '@/components/ui/Feedback/ConfirmProvider' {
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
export const ConfirmProvider: import('react').ComponentType<{ children: import('react').ReactNode }>;
export function useConfirm(): ConfirmContextValue;
}
