/**
 * Ambient, type-only host contracts for isolated autonomous-submodule compilation.
 * Aligned 1:1 with host src/lib/api.ts, src/lib/session_identity.ts, src/lib/logger.ts,
 * src/lib/socket, src/lib/display_value.ts, src/config/env.ts, and @/components/ui/*.
 */
declare module '@/lib/api' {
  import type { z } from 'zod';

  export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  }

  export interface ValidationErrorItem {
    field: string;
    message: string;
  }

  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
    meta?: PaginationMeta;
    requestId: string;
  }

  export interface ApiFailure {
    success: false;
    message: string;
    data: null;
    error: string;
    errorCode: string;
    statusCode: number;
    requestId: string;
    validationErrors?: ValidationErrorItem[];
  }

  export interface UserProfile {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    permissions?: string[];
  }

  export type ApiResponse<T> = (ApiSuccess<T> | ApiFailure) & {
    statusCode?: number;
  };

  export type ApiFetchOptions = RequestInit & {
    dataSchema?: z.ZodTypeAny;
    responseSchema?: z.ZodTypeAny;
    schema?: z.ZodTypeAny;
  };

  export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getUser(): UserProfile | null;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null>;
  export function logout(): Promise<void>;
}

declare module '@/lib/session_identity' {
  export interface UserProfile {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    permissions?: string[];
  }
  export function getUser(): UserProfile | null;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null>;
}

declare module '@/config/env' {
  export const env: {
    readonly NODE_ENV: string;
    readonly NEXT_PUBLIC_API_URL: string;
    readonly NEXT_PUBLIC_AUTH_DEMO_MODE: string;
    readonly NEXT_PUBLIC_API_DEMO_MODE: string;
    readonly NEXT_PUBLIC_LANDING_FACEBOOK_URL: string;
    readonly NEXT_PUBLIC_LANDING_INSTAGRAM_URL: string;
    readonly NEXT_PUBLIC_LANDING_X_URL: string;
    readonly NEXT_PUBLIC_LANDING_YOUTUBE_URL: string;
    readonly NEXT_PUBLIC_LANDING_EMAIL: string;
    readonly NEXT_PUBLIC_LANDING_PHONE: string;
    readonly NEXT_PUBLIC_LANDING_ADDRESS: string;
    readonly NEXT_PUBLIC_GYM_NAME: string;
    readonly NEXT_PUBLIC_GYM_PHONE: string;
  };
  export default env;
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
  export function getSocket(): unknown;
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/usePermissions' {
  import type { UserProfile } from '@/lib/session_identity';
  export type UserSessionData = UserProfile;
  export function usePermissions(): {
    can: (permission: string) => boolean;
    user: UserSessionData | null;
  };
  export default usePermissions;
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
    dismiss: (id?: string | number) => void;
  };
  export default toast;
}

declare module '@/components/ui/CopyButton' {
  import type React from 'react';
  export interface CopyButtonProps {
    value: string;
    className?: string;
    ariaLabel?: string;
  }
  const CopyButton: React.FC<CopyButtonProps>;
  export default CopyButton;
}

declare module '@/components/ui/*' {
  import type React from 'react';
  export type StubComponentProps = React.PropsWithChildren<Record<string, unknown>>;
  const Component: React.FC<StubComponentProps>;
  export default Component;
  export const Button: React.FC<StubComponentProps>;
  export const Dialog: React.FC<StubComponentProps>;
  export const Input: React.FC<StubComponentProps>;
  export const Card: React.FC<StubComponentProps>;
}
