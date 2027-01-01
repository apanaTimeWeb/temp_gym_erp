// Standalone-only ambient host contracts for this autonomous leaf.
// These declarations mirror real host modules 1:1 for isolated leaf checks only; integrate real host modules in production.
declare module '@/lib/api' {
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
    error?: string;
    errorCode: string;
    statusCode: number;
    requestId: string;
    validationErrors?: ValidationErrorItem[];
  }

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

  export function apiFetch<T>(endpoint: string, options?: ApiFetchOptions): Promise<ApiResponse<T>>;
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
    warn: (message: string, ...args: unknown[]) => void;
    error: (message: string, ...args: unknown[]) => void;
    debug: (message: string, ...args: unknown[]) => void;
  };
}

declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}

declare module '@/lib/whatsapp_formatter' {
  export interface WhatsAppReceiptSection {
    title?: string;
    items: Record<string, string>;
  }

  export interface WhatsAppReceiptPayload {
    title?: string;
    subtitle?: string;
    date?: string;
    customerInfo?: Record<string, string>;
    sections?: WhatsAppReceiptSection[];
    footer?: string;
  }

  export const WhatsAppFormatter: {
    formatReceipt(payload: WhatsAppReceiptPayload): string;
  };
}

declare module '@/components/ui/manager_confirm_provider/ManagerConfirmProvider' {
  import type { ReactNode } from 'react';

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

  export function useConfirm(): ManagerConfirmContextValue;
  export function useManagerConfirm(): ManagerConfirmContextValue;
  export function ManagerConfirmProvider(props: { children: ReactNode }): ReactNode;
}
