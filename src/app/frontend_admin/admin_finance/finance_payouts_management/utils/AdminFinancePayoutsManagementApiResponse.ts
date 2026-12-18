"use client";
// RESPONSIBILITY: Enforces the canonical API envelope, validates payloads via Zod, and maps 400 field errors into RHF.
// SCOPE: Generic transport/form-contract utility only; zero admin business fields or endpoints.

import { StatusCodes } from 'http-status-codes';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ZodType } from 'zod';
import { apiFetch, type ApiResponse } from '@/lib/api';

export type AdminFinancePayoutsManagementApiValidationIssue = { field: string; message: string };
export type AdminFinancePayoutsManagementApiFailureShape = {
  success: false;
  message: string;
  data: null;
  errorCode: string;
  statusCode: number;
  requestId: string;
  validationErrors?: AdminFinancePayoutsManagementApiValidationIssue[];
};
export type AdminFinancePayoutsManagementApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  requestId: string;
  meta?: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
};

export class AdminFinancePayoutsManagementApiResponseError extends Error {
  readonly success = false as const;
  readonly data = null;
  readonly errorCode: string;
  readonly statusCode: number;
  readonly requestId: string;
  readonly validationErrors?: AdminFinancePayoutsManagementApiValidationIssue[];

  constructor(failure: AdminFinancePayoutsManagementApiFailureShape) {
    super(failure.message || 'The request failed.');
    this.name = 'AdminFinancePayoutsManagementApiResponseError';
    this.errorCode = failure.errorCode;
    this.statusCode = failure.statusCode;
    this.requestId = failure.requestId;
    this.validationErrors = failure.validationErrors;
  }
}

const invalidEnvelopeError = (message: string, requestId = 'client-invalid-envelope') =>
  new AdminFinancePayoutsManagementApiResponseError({
    success: false,
    message,
    data: null,
    errorCode: 'INVALID_API_ENVELOPE',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  });

/** Runs apiFetch, enforces the canonical envelope, and optionally validates data against dataSchema. */
export async function adminPayoutsManagementApiFetch<T>(
  endpoint: string,
  options?: RequestInit & { dataSchema?: ZodType<T> },
): Promise<AdminFinancePayoutsManagementApiSuccess<T>> {
  const { dataSchema, ...requestInit } = options ?? {};
  const response = (await apiFetch<T>(endpoint, requestInit)) as ApiResponse<T>;
  if (!response || typeof response !== 'object' || typeof response.success !== 'boolean') {
    throw invalidEnvelopeError('The server returned an invalid API response envelope.');
  }
  if (response.success === false) {
    const failure = response as unknown as Partial<AdminFinancePayoutsManagementApiFailureShape>;
    const hasCanonical =
      typeof failure.message === 'string' && failure.message.trim().length > 0 && failure.data === null &&
      typeof failure.errorCode === 'string' && failure.errorCode.trim().length > 0 &&
      typeof failure.statusCode === 'number' && Number.isInteger(failure.statusCode) && failure.statusCode >= StatusCodes.BAD_REQUEST &&
      typeof failure.requestId === 'string' && failure.requestId.trim().length > 0;
    const validIssues = failure.validationErrors === undefined || (
      failure.statusCode === StatusCodes.BAD_REQUEST && Array.isArray(failure.validationErrors) &&
      failure.validationErrors.every((i) => Boolean(i) && typeof i.field === 'string' && i.field.trim() && typeof i.message === 'string' && i.message.trim())
    );
    if (!hasCanonical || !validIssues) {
      throw invalidEnvelopeError('The server failure response does not satisfy the required API envelope.', typeof failure.requestId === 'string' && failure.requestId.trim() ? failure.requestId : 'client-invalid-envelope');
    }
    throw new AdminFinancePayoutsManagementApiResponseError(failure as AdminFinancePayoutsManagementApiFailureShape);
  }
  if (typeof response.message !== 'string' || !Object.prototype.hasOwnProperty.call(response, 'data') || response.data === null || response.data === undefined || typeof response.requestId !== 'string' || !response.requestId.trim()) {
    throw invalidEnvelopeError('The server response does not satisfy the required success envelope.');
  }
  if (dataSchema) {
    const parsed = dataSchema.safeParse(response.data);
    if (!parsed.success) throw invalidEnvelopeError('The server response payload does not match the expected contract schema.', response.requestId);
    return { ...(response as unknown as AdminFinancePayoutsManagementApiSuccess<T>), data: parsed.data };
  }
  return response as unknown as AdminFinancePayoutsManagementApiSuccess<T>;
}

/** Maps only canonical 400 validation issues onto real fields exposed by the current form. */
export function applyAdminFinancePayoutsManagementApiValidationErrors<T extends FieldValues>(error: unknown, currentValues: T, setError: UseFormSetError<T>): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as Partial<AdminFinancePayoutsManagementApiFailureShape>;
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
