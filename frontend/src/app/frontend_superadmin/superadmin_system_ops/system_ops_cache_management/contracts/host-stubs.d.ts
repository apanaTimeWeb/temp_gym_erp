// Ambient declarations for host-only dependencies used by the standalone System Ops cache management slice.
// Kept 1:1 with host src/lib/* and approved infra signatures (7/7 core stubs; extraHost: []).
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

declare module '@/components/ui/Tooltip' {
  import type React from 'react';
  export interface TooltipProps {
    content: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    side?: 'top' | 'bottom' | 'left' | 'right';
  }
  export function Tooltip(props: TooltipProps): React.ReactElement;
  export default Tooltip;
}

declare module '@/components/ui/ProgressBar' {
  import type React from 'react';
  export interface ProgressBarProps {
    value: number;
    max?: number;
    label?: string;
    tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
    className?: string;
    'data-testid'?: string;
  }
  export function ProgressBar(props: ProgressBarProps): React.ReactElement;
  export default ProgressBar;
}
