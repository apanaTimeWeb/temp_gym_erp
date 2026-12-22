// RESPONSIBILITY: Defines the host-stubs.d route, lifecycle boundary, or module support artifact for subscriptions_management; it does not expand the feature's approved scope.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_finance/finance_subscription_payment_methods/contracts/host-stubs.d.ts)

/**
 * Isolated-host declarations for this feature ZIP only.
 * Do not include this file in a full host application's TypeScript program; host infrastructure owns
 * the real contracts. See Section 21 of this feature's _features.md.
 */
declare module '@/lib/api' {
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
    requestId: string;
    meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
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
  export type ValidationErrorItem = NonNullable<ApiFailure['validationErrors']>[number];
  export type ApiResponse<T> = (ApiSuccess<T> | ApiFailure) & {
    status?: number;
    ok?: boolean;
    json?: () => Promise<unknown>;
    text?: () => Promise<string>;
  };
  type SafeSchema = { safeParse(value: unknown): { success: boolean; data?: unknown } };
  export type ApiFetchOptions = RequestInit & {
    dataSchema?: SafeSchema;
    responseSchema?: SafeSchema;
    schema?: SafeSchema;
  };
  export interface UserProfile {
    id: string;
    name?: string;
    email?: string;
    role?: string;
    tenantId?: string;
    branchId?: string;
    permissions?: string[];
  }
  export function apiFetch<T = unknown>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
  export function getVerifiedSessionUser(): UserProfile | null;
  export function getUser(): UserProfile | null;
  export function logout(): Promise<void>;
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

declare module '@/components/ui/*' {
  import type * as React from 'react';
  export type StubComponentProps = React.PropsWithChildren<Record<string, unknown>>;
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
