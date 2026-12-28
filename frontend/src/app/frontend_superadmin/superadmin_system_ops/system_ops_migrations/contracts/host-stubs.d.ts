/**
 * Ambient host contracts (7/7 cap, extraHost: []) for isolated Superadmin migrations compilation.
 * Declarations match actual host signatures 1:1 with no raw `any`.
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

declare module '@/components/ui/CopyButton' {
export interface CopyButtonProps {
    value?: string;
    text?: string;
    label?: string;
    className?: string;
    'data-testid'?: string;
  }
export function CopyButton(props: CopyButtonProps): import('react').ReactElement;
export default CopyButton;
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
