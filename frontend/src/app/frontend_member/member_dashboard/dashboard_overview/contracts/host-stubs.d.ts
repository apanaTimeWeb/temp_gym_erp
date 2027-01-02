// SUBMODULE OWNERSHIP: Ambient host declarations matching src/lib/api.ts and src/lib/display_value.ts 1:1.
declare module '@/lib/api' {
  export interface ApiSuccess<T> { success: true; message: string; data: T; requestId: string }
  export interface ApiFailure { success: false; message: string; data: null; errorCode: string; statusCode: number; requestId: string }
  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
  export interface UserProfile { id?: string; tenantId?: string; branchId?: string }
  export function apiFetch<T = unknown>(endpoint: string, options?: RequestInit & { dataSchema?: unknown }): Promise<ApiResponse<T>>;
  export function getVerifiedSessionUser(signal?: AbortSignal): Promise<UserProfile | null>;
}
declare module '@/lib/display_value' {
  export function displayValue(value: unknown): string;
}
