"use client";
// RESPONSIBILITY: Enforces the canonical API envelope and maps HTTP 400 flat field errors into React Hook Form.
import { StatusCodes } from 'http-status-codes';
import type { ZodType } from 'zod';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export type AdminSettingsManagementApiValidationIssue = { field: string; message: string };
export type AdminSettingsManagementApiFailureShape = {
  success: false; message: string; data: null; errorCode: string; statusCode: number; requestId: string;
  validationErrors?: AdminSettingsManagementApiValidationIssue[];
};
export type AdminSettingsManagementApiSuccess<T> = {
  success: true; message: string; data: T; requestId: string;
  meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
};

export class AdminSettingsManagementApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: AdminSettingsManagementApiValidationIssue[];

  constructor(failure: AdminSettingsManagementApiFailureShape) {
    super(failure.message || 'The request failed.');
    this.name = 'AdminSettingsManagementApiResponseError';
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
    this.validationErrors = failure.validationErrors;
  }
}

const isNonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const invalidEnvelope = (message: string, requestId = 'client-invalid-envelope', errorCode = 'INVALID_API_ENVELOPE') =>
  new AdminSettingsManagementApiResponseError({
    success: false, message, data: null, errorCode, statusCode: StatusCodes.BAD_GATEWAY, requestId,
  });

/** Runs apiFetch and rejects failure envelopes so React Query never runs success effects for success:false. */
export async function adminSettingsManagementApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: ZodType<T> },
): Promise<AdminSettingsManagementApiSuccess<T>> {
  const { dataSchema, ...fetchOptions } = options ?? {};
  const response = (await apiFetch<T>(
    endpoint,
    Object.keys(fetchOptions).length > 0 ? fetchOptions : undefined,
  )) as ApiResponse<T>;
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw invalidEnvelope('The server returned an invalid API response envelope.');
  }
  if (response.success === false) {
    const failure = response as unknown as Partial<AdminSettingsManagementApiFailureShape>;
    const validFailure = isNonEmpty(failure.message) && failure.data === null && isNonEmpty(failure.errorCode) &&
      typeof failure.statusCode === 'number' && Number.isInteger(failure.statusCode) &&
      failure.statusCode >= StatusCodes.BAD_REQUEST && isNonEmpty(failure.requestId);
    const validIssues = failure.validationErrors === undefined || (
      failure.statusCode === StatusCodes.BAD_REQUEST && Array.isArray(failure.validationErrors) &&
      failure.validationErrors.every((issue) => Boolean(issue) && isNonEmpty(issue.field) && isNonEmpty(issue.message))
    );
    if (!validFailure || !validIssues) {
      throw invalidEnvelope(
        'The server failure response does not satisfy the required API envelope.',
        isNonEmpty(failure.requestId) ? failure.requestId : 'client-invalid-envelope',
      );
    }
    throw new AdminSettingsManagementApiResponseError(failure as AdminSettingsManagementApiFailureShape);
  }
  if (
    typeof response.message !== 'string' || !Object.prototype.hasOwnProperty.call(response, 'data') ||
    response.data === undefined || !isNonEmpty(response.requestId)
  ) {
    throw invalidEnvelope('The server response does not satisfy the required success envelope.');
  }
  if (dataSchema) {
    const parsed = dataSchema.safeParse(response.data);
    if (!parsed.success) {
      throw invalidEnvelope('The server response payload failed validation.', response.requestId, 'INVALID_API_PAYLOAD');
    }
    return { ...(response as unknown as AdminSettingsManagementApiSuccess<T>), data: parsed.data };
  }
  return response as unknown as AdminSettingsManagementApiSuccess<T>;
}

/** Maps only canonical 400 validation issues onto flat fields exposed by the current form. */
export function applyAdminSettingsManagementApiValidationErrors<T extends FieldValues>(
  error: unknown,
  currentValues: T,
  setError: UseFormSetError<T>,
): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as Partial<AdminSettingsManagementApiFailureShape>;
  if (candidate.success !== false || candidate.statusCode !== StatusCodes.BAD_REQUEST || !Array.isArray(candidate.validationErrors)) return false;
  const allowedFields = new Set(Object.keys(currentValues).filter((key) =>
    currentValues[key] === null || typeof currentValues[key] !== 'object'
  ));
  let applied = 0;
  for (const issue of candidate.validationErrors) {
    if (!issue || !isNonEmpty(issue.field) || !isNonEmpty(issue.message)) continue;
    if (!allowedFields.has(issue.field)) continue;
    setError(issue.field as Path<T>, { type: 'server', message: issue.message });
    applied += 1;
  }
  return applied > 0;
}
