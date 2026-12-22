"use client";
// RESPONSIBILITY: Enforces canonical ApiResponse envelope validation for data_export_requests.
// SCOPE: Transport validation boundary wrapping @/lib/api apiFetch.

import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

export type AdminDataExportApiFailureShape = {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
};

export type AdminDataExportApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Typed error preserving canonical backend failure metadata. */
export class AdminDataExportRequestsApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly error?: string;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;

  constructor(failure: AdminDataExportApiFailureShape) {
    super(failure.message || 'The export request failed.');
    this.name = 'AdminDataExportRequestsApiResponseError';
    this.error = failure.error;
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
  }
}

/** Executes @/lib/api apiFetch and enforces canonical envelope + Zod payload validation. */
export async function adminDataExportRequestsApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: { safeParse?: (input: unknown) => { success: boolean; data?: T } } },
): Promise<AdminDataExportApiSuccess<T>> {
  const response = await apiFetch<T>(endpoint, options) as ApiResponse<T>;
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw new AdminDataExportRequestsApiResponseError({
      success: false,
      message: 'The server returned an invalid API response envelope.',
      data: null,
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'client-invalid-envelope',
    });
  }
  if (response.success === false) {
    const failure = response as unknown as Partial<AdminDataExportApiFailureShape>;
    const validStatus = typeof failure.statusCode === 'number'
      && Number.isInteger(failure.statusCode)
      && failure.statusCode >= StatusCodes.BAD_REQUEST;
    throw new AdminDataExportRequestsApiResponseError({
      success: false,
      message: typeof failure.message === 'string' && failure.message.trim() ? failure.message : 'Request failed.',
      data: null,
      ...(typeof failure.error === 'string' ? { error: failure.error } : {}),
      errorCode: typeof failure.errorCode === 'string' && failure.errorCode.trim() ? failure.errorCode : 'EXPORT_ERROR',
      statusCode: validStatus ? (failure.statusCode as number) : StatusCodes.BAD_GATEWAY,
      requestId: typeof failure.requestId === 'string' && failure.requestId.trim() ? failure.requestId : 'client-failure',
    });
  }
  if (options?.dataSchema?.safeParse) {
    const parsed = options.dataSchema.safeParse(response.data);
    if (!parsed.success) {
      throw new AdminDataExportRequestsApiResponseError({
        success: false,
        message: 'The server response payload failed contract validation.',
        data: null,
        errorCode: 'INVALID_API_ENVELOPE',
        statusCode: StatusCodes.BAD_GATEWAY,
        requestId: response.requestId,
      });
    }
    return { ...(response as unknown as AdminDataExportApiSuccess<T>), data: parsed.data as T };
  }
  return response as unknown as AdminDataExportApiSuccess<T>;
}
