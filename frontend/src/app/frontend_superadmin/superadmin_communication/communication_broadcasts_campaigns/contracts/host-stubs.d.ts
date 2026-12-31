// Ambient host contracts required by the isolated feature ZIP guarantee.
// Kept 1:1 with host src/lib/* and src/hooks/* public signatures (7/7 core stubs; @/components/ui/SearchableDropdown documented outside cap).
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

declare module '@/hooks/useUrlState' {
  export function useUrlState(): {
    getParam: (key: string, fallback?: string) => string;
    setParam: (key: string, value: string) => void;
    setParams: (updates: Record<string, string>) => void;
  };
  export default useUrlState;
}

declare module '@/components/ui/Feedback/ConfirmProvider' {
  export const ConfirmProvider: import('react').ComponentType<import('react').PropsWithChildren>;
  export interface ConfirmOptions {
    title: string;
    message: string;
    type?: 'warning' | 'danger' | 'info' | 'success' | 'default';
    confirmText?: string;
    cancelText?: string;
  }
  export function useConfirm(): { confirm: (options: ConfirmOptions) => Promise<boolean> };
}
