// Standalone-only ambient host contracts matching real host src/lib/* signatures 1:1.
// Used for isolated leaf typecheck/tests; host runtime provides the real modules.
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
  type SafeSchema = { safeParse(value: unknown): { success: boolean; data?: unknown } };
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

declare module '@/lib/usePermissions' {
  import type { UserProfile } from '@/lib/api';
  export type UserSessionData = UserProfile;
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
  export function displayValue(value: unknown): string;
}

declare module '@/components/ui/CopyButton' {
  import type React from 'react';
  export interface CopyButtonProps {
    value?: string;
    text?: string;
    label?: string;
    className?: string;
    'data-testid'?: string;
  }
  export const CopyButton: React.FC<CopyButtonProps>;
  export default CopyButton;
}

declare module '@/components/ui/manager_confirm_provider/ManagerConfirmProvider' {
  import type React from 'react';
  export type ManagerConfirmType = 'danger' | 'warning' | 'info' | 'default';
  export interface ManagerConfirmOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: ManagerConfirmType;
  }
  export interface ManagerConfirmContextValue {
    confirm: (options: ManagerConfirmOptions) => Promise<boolean>;
  }
  export const ManagerConfirmContext: React.Context<ManagerConfirmContextValue | undefined>;
  export function useConfirm(): ManagerConfirmContextValue;
  export function useManagerConfirm(): ManagerConfirmContextValue;
  export function ManagerConfirmProvider({ children }: { children: React.ReactNode }): React.JSX.Element;
}
