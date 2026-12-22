"use client";
// RESPONSIBILITY: Enforces the canonical API envelope and maps canonical HTTP 400 field errors into React Hook Form.
// SCOPE: Generic transport/form-contract utility only; zero business fields or endpoints.
import { StatusCodes } from 'http-status-codes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export type AdminAttendanceReportsAnalyticsApiValidationIssue = { field: string; message: string };
export type AdminAttendanceReportsAnalyticsApiFailureShape = {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: AdminAttendanceReportsAnalyticsApiValidationIssue[];
};
export type AdminAttendanceReportsAnalyticsApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
  meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
};

export class AdminAttendanceReportsAnalyticsApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: AdminAttendanceReportsAnalyticsApiValidationIssue[];

  constructor(failure: AdminAttendanceReportsAnalyticsApiFailureShape) {
    super(failure.message || 'The request failed.');
    this.name = 'AdminAttendanceReportsAnalyticsApiResponseError';
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
    this.validationErrors = failure.validationErrors;
  }
}

export async function adminAttendanceReportsAnalyticsApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: unknown },
): Promise<AdminAttendanceReportsAnalyticsApiSuccess<T>> {
  const response = await apiFetch<T>(endpoint, options) as ApiResponse<T>;
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw new AdminAttendanceReportsAnalyticsApiResponseError({
      success: false, message: 'The server returned an invalid API response envelope.',
      data: null, errorCode: 'INVALID_API_ENVELOPE', statusCode: StatusCodes.BAD_GATEWAY, requestId: 'client-invalid-envelope',
    });
  }
  if (response.success === false) {
    const failure = response as unknown as Partial<AdminAttendanceReportsAnalyticsApiFailureShape>;
    const hasCanonicalFailure =
      typeof failure.message === 'string' && failure.message.trim().length > 0 && failure.data === null &&
      typeof failure.errorCode === 'string' && failure.errorCode.trim().length > 0 &&
      typeof failure.statusCode === 'number' && Number.isInteger(failure.statusCode) && failure.statusCode >= StatusCodes.BAD_REQUEST &&
      typeof failure.requestId === 'string' && failure.requestId.trim().length > 0;
    const validIssues = failure.validationErrors === undefined || (
      failure.statusCode === StatusCodes.BAD_REQUEST && Array.isArray(failure.validationErrors) &&
      failure.validationErrors.every((i) => Boolean(i) && typeof i.field === 'string' && i.field.trim().length > 0 && typeof i.message === 'string' && i.message.trim().length > 0)
    );
    if (!hasCanonicalFailure || !validIssues) {
      throw new AdminAttendanceReportsAnalyticsApiResponseError({
        success: false, message: 'The server failure response does not satisfy the required API envelope.',
        data: null, errorCode: 'INVALID_API_ENVELOPE', statusCode: StatusCodes.BAD_GATEWAY,
        requestId: typeof failure.requestId === 'string' && failure.requestId.trim() ? failure.requestId : 'client-invalid-envelope',
      });
    }
    throw new AdminAttendanceReportsAnalyticsApiResponseError(failure as AdminAttendanceReportsAnalyticsApiFailureShape);
  }
  if (typeof response.message !== 'string' || !Object.prototype.hasOwnProperty.call(response, 'data') || response.data === null || response.data === undefined || typeof response.requestId !== 'string' || !response.requestId.trim()) {
    throw new AdminAttendanceReportsAnalyticsApiResponseError({
      success: false, message: 'The server response does not satisfy the required success envelope.',
      data: null, errorCode: 'INVALID_API_ENVELOPE', statusCode: StatusCodes.BAD_GATEWAY, requestId: 'client-invalid-envelope',
    });
  }
  return response as unknown as AdminAttendanceReportsAnalyticsApiSuccess<T>;
}

export function applyAdminAttendanceReportsAnalyticsApiValidationErrors<T extends FieldValues>(
  error: unknown,
  currentValues: T,
  setError: UseFormSetError<T>,
): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as Partial<AdminAttendanceReportsAnalyticsApiFailureShape>;
  if (candidate.success !== false || candidate.statusCode !== StatusCodes.BAD_REQUEST || !Array.isArray(candidate.validationErrors)) return false;
  let applied = 0;
  for (const issue of candidate.validationErrors) {
    if (!issue || typeof issue.field !== 'string' || typeof issue.message !== 'string' || !issue.message.trim()) continue;
    let current: unknown = currentValues;
    const isKnownField = issue.field.split('.').every((seg) => {
      if (!seg || seg === '__proto__' || seg === 'prototype' || seg === 'constructor' || current === null || typeof current !== 'object' || !Object.prototype.hasOwnProperty.call(current, seg)) return false;
      current = (current as Record<string, unknown>)[seg];
      return true;
    });
    if (!isKnownField) continue;
    setError(issue.field as Path<T>, { type: 'server', message: issue.message });
    applied += 1;
  }
  return applied > 0;
}
