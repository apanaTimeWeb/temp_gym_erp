/** Ambient host contracts (7/7 cap) for the System Ops Backups presentation leaf.
 *  Standard host UI primitives (@/components/ui/CopyButton, @/components/ui/Pagination, @/components/ui/SearchableDropdown)
 *  are consumed directly from the host app outside this 7-contract manifest. */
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
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
export interface ApiFetchSchemaLike {
    parse(value: unknown): unknown;
  }
export interface ApiFetchOptions extends RequestInit {
    dataSchema?: ApiFetchSchemaLike;
    responseSchema?: ApiFetchSchemaLike;
  }
export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
export function getUser(): { name?: string; email?: string; role?: string; avatar?: string; id?: string } | null;
export function logout(): Promise<void>;
}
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
    type?: 'warning' | 'danger' | 'info' | 'success';
    confirmText?: string;
    cancelText?: string;
  }
export function useConfirm(): { confirm: (options: ConfirmOptions) => Promise<boolean> };
}
declare module '@/hooks/useDebouncedValue' {
export function useDebouncedValue<T>(value: T, delayMs?: number): T;
}
declare module '@/hooks/useUrlState' {
export function useUrlState(): {
    getParam: (key: string, fallback?: string) => string;
    setParam: (key: string, value: string) => void;
    setParams: (updates: Record<string, string>) => void;
  };
export default useUrlState;
}
