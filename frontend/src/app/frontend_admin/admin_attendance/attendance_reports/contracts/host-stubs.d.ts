// RESPONSIBILITY: Ambient host infrastructure declarations for isolated module compilation (<= 7 external contracts).
// DATA FLOW: host infra boundary → host-stubs.d.ts (excluded from full host tsconfig).

declare module '@/lib/api' {
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
    meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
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
  export interface UserSessionData {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    permissions?: string[];
  }
  export function usePermissions(): { can: (permission: string) => boolean; user: UserSessionData | null };
}

declare module '@/lib/logger' {
  export interface Logger {
    info(message: string, ...args: unknown[]): void;
    error(message: string, ...args: unknown[]): void;
    warn(message: string, ...args: unknown[]): void;
    debug(message: string, ...args: unknown[]): void;
  }
  export const logger: Logger;
}

declare module '@/lib/socket' {
  export interface SocketService {
    subscribe<T>(event: string, callback: (data: T) => void): () => void;
    emit(event: string, payload: unknown): void;
  }
  export const socketService: SocketService;
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/toast' {
  export type AppToastOptions = Record<string, unknown> & { id?: string | number };
  export const toast: {
    readonly success: (message: string, options?: AppToastOptions) => string | number;
    readonly error: (message: string, options?: AppToastOptions) => string | number;
    readonly warning: (message: string, options?: AppToastOptions) => string | number;
    readonly info: (message: string, options?: AppToastOptions) => string | number;
    readonly loading: (message: string, options?: AppToastOptions) => string | number;
    readonly message: (message: string, options?: AppToastOptions) => string | number;
    readonly dismiss: (id?: string | number) => string | number;
  };
  export default toast;
}

declare module '@/components/ui/*' {
  import type * as React from 'react';
  export type StubComponentProps = React.PropsWithChildren<Record<string, unknown>>;
  export const CopyButton: React.FC<{ value?: string; text?: string; label?: string; className?: string }>;
  export const Button: React.FC<StubComponentProps>;
  export const Dialog: React.FC<StubComponentProps>;
  export const Input: React.FC<StubComponentProps>;
  export const Card: React.FC<StubComponentProps>;
  export const Select: React.FC<StubComponentProps>;
  export const Checkbox: React.FC<StubComponentProps>;
  export const Badge: React.FC<StubComponentProps>;
  const Component: React.FC<StubComponentProps>;
  export default Component;
}
