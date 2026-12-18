"use client";
// RESPONSIBILITY: Enforces the canonical API envelope and Zod schema validation for reports_cross_domain_overview.
// DATA FLOW: feature API client → adminReportsCrossDomainOverviewApiFetch → @/lib/api (apiFetch).

import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { ZodType } from 'zod';

export type AdminReportsOverviewApiFailureShape = {
  success: false;
  message: string;
  data: null;
  errorCode: string;
  statusCode: number;
  requestId: string;
};

export type AdminReportsOverviewApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Error retaining the sanitized backend failure envelope for query consumers. */
export class AdminReportsOverviewApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;

  constructor(failure: AdminReportsOverviewApiFailureShape) {
    super(failure.message || 'The request failed.');
    this.name = 'AdminReportsOverviewApiResponseError';
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
  }
}

/** Runs apiFetch, verifies ApiResponse<T> envelopes, and validates data via Zod. */
export async function adminReportsCrossDomainOverviewApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: ZodType<T> },
): Promise<AdminReportsOverviewApiSuccess<T>> {
  const { dataSchema, ...fetchOptions } = options ?? {};
  const response = await apiFetch<T>(endpoint, fetchOptions) as ApiResponse<T>;

  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw new AdminReportsOverviewApiResponseError({
      success: false,
      message: 'The server returned an invalid API response envelope.',
      data: null,
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'client-invalid-envelope',
    });
  }

  if (response.success === false) {
    const failure = response as unknown as Partial<AdminReportsOverviewApiFailureShape>;
    throw new AdminReportsOverviewApiResponseError({
      success: false,
      message: typeof failure.message === 'string' && failure.message.trim()
        ? failure.message
        : 'The server failure response does not satisfy the required API envelope.',
      data: null,
      errorCode: typeof failure.errorCode === 'string' && failure.errorCode.trim()
        ? failure.errorCode
        : 'INVALID_API_ENVELOPE',
      statusCode: typeof failure.statusCode === 'number' && Number.isInteger(failure.statusCode)
        ? failure.statusCode
        : StatusCodes.BAD_GATEWAY,
      requestId: typeof failure.requestId === 'string' && failure.requestId.trim()
        ? failure.requestId
        : 'client-invalid-envelope',
    });
  }

  if (
    typeof response.message !== 'string' ||
    !Object.prototype.hasOwnProperty.call(response, 'data') ||
    response.data === undefined ||
    typeof response.requestId !== 'string' ||
    !response.requestId.trim()
  ) {
    throw new AdminReportsOverviewApiResponseError({
      success: false,
      message: 'The server response does not satisfy the required success envelope.',
      data: null,
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'client-invalid-envelope',
    });
  }

  if (dataSchema) {
    const parsedData = dataSchema.safeParse(response.data);
    if (!parsedData.success) {
      throw new AdminReportsOverviewApiResponseError({
        success: false,
        message: 'The server response data does not satisfy the expected schema.',
        data: null,
        errorCode: 'INVALID_API_SCHEMA',
        statusCode: StatusCodes.BAD_GATEWAY,
        requestId: response.requestId,
      });
    }
    return { ...(response as unknown as AdminReportsOverviewApiSuccess<T>), data: parsedData.data };
  }

  return response as unknown as AdminReportsOverviewApiSuccess<T>;
}
