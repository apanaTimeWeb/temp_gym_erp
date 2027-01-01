"use client";
// RESPONSIBILITY: Enforces the canonical API envelope and schema validation for gyms_comparison.
// DATA FLOW: apiFetch transport -> envelope & Zod verification -> typed success data or AdminGymsComparisonApiResponseError.

import { StatusCodes } from 'http-status-codes';
import type { ZodType } from 'zod';
import { apiFetch, type ApiResponse } from '@/lib/api';

export type AdminGymsComparisonApiValidationIssue = { field: string; message: string };
export type AdminGymsComparisonApiFailureShape = {
  success: false;
  message: string;
  data: null;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: AdminGymsComparisonApiValidationIssue[];
};
export type AdminGymsComparisonApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
};

/** Error retaining the server failure envelope so queries and boundaries surface real errors without silent mock fallbacks. */
export class AdminGymsComparisonApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: AdminGymsComparisonApiValidationIssue[];

  constructor(failure: AdminGymsComparisonApiFailureShape) {
    super(failure.message || 'The request failed.');
    this.name = 'AdminGymsComparisonApiResponseError';
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
    this.validationErrors = failure.validationErrors;
  }
}

/** Executes apiFetch, rejects malformed/failure envelopes, and validates response payloads against an optional Zod schema. */
export async function adminGymsComparisonApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: ZodType<T> },
): Promise<AdminGymsComparisonApiSuccess<T>> {
  const { dataSchema, ...requestOptions } = options ?? {};
  const response = (await apiFetch<T>(endpoint, requestOptions)) as ApiResponse<T>;
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw new AdminGymsComparisonApiResponseError({
      success: false,
      message: 'The server returned an invalid API response envelope.',
      data: null,
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'client-invalid-envelope',
    });
  }
  if (response.success === false) {
    const failure = response as unknown as Partial<AdminGymsComparisonApiFailureShape>;
    const hasCanonicalFailureFields =
      typeof failure.message === 'string' && failure.message.trim().length > 0 &&
      failure.data === null &&
      typeof failure.errorCode === 'string' && failure.errorCode.trim().length > 0 &&
      typeof failure.statusCode === 'number' && Number.isInteger(failure.statusCode) && failure.statusCode >= StatusCodes.BAD_REQUEST &&
      typeof failure.requestId === 'string' && failure.requestId.trim().length > 0;
    if (!hasCanonicalFailureFields) {
      throw new AdminGymsComparisonApiResponseError({
        success: false,
        message: 'The server failure response does not satisfy the required API envelope.',
        data: null,
        errorCode: 'INVALID_API_ENVELOPE',
        statusCode: StatusCodes.BAD_GATEWAY,
        requestId: typeof failure.requestId === 'string' && failure.requestId.trim() ? failure.requestId : 'client-invalid-envelope',
      });
    }
    throw new AdminGymsComparisonApiResponseError(failure as AdminGymsComparisonApiFailureShape);
  }
  if (
    typeof response.message !== 'string' ||
    !Object.prototype.hasOwnProperty.call(response, 'data') ||
    response.data === null ||
    response.data === undefined ||
    typeof response.requestId !== 'string' ||
    !response.requestId.trim()
  ) {
    throw new AdminGymsComparisonApiResponseError({
      success: false,
      message: 'The server response does not satisfy the required success envelope.',
      data: null,
      errorCode: 'INVALID_API_ENVELOPE',
      statusCode: StatusCodes.BAD_GATEWAY,
      requestId: 'client-invalid-envelope',
    });
  }
  if (dataSchema) {
    const parsed = dataSchema.safeParse(response.data);
    if (!parsed.success) {
      throw new AdminGymsComparisonApiResponseError({
        success: false,
        message: 'The server response payload failed schema validation.',
        data: null,
        errorCode: 'INVALID_API_ENVELOPE',
        statusCode: StatusCodes.BAD_GATEWAY,
        requestId: response.requestId,
      });
    }
    return { ...response, data: parsed.data } as AdminGymsComparisonApiSuccess<T>;
  }
  return response as AdminGymsComparisonApiSuccess<T>;
}
