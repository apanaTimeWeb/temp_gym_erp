// SUBMODULE OWNERSHIP: Ambient host contract declarations matching src/lib/api.ts 1:1 (Web Frontend Rule 14).
declare module '@/lib/api' {
  export interface ApiSuccess<T> {
    success: true;
    message: string;
    data: T;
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
  export type ApiFetchOptions = RequestInit & {
    dataSchema?: { safeParse(value: unknown): { success: boolean; data?: unknown } };
  };
  export function apiFetch<T = unknown>(
    endpoint: string,
    options?: ApiFetchOptions,
  ): Promise<ApiResponse<T>>;
}
