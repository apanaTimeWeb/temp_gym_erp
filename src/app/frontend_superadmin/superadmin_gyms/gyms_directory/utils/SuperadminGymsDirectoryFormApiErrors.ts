/** Leaf-local typed preservation and safe mapping for backend 400 validation envelopes. */
import { StatusCodes } from 'http-status-codes';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /\b(TypeError|ReferenceError|SyntaxError|RangeError|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|SQLSTATE|stack\s*trace)\b|\bat\s+\S+\s*\(/i;

export interface SuperadminGymsDirectoryValidationItem {
  field: string;
  message: string;
}

export interface SuperadminGymsDirectoryFormApiError extends Error {
  validationErrors: readonly SuperadminGymsDirectoryValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function sanitizeSuperadminGymsDirectoryErrorMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  fallbackMessage: string,
): string {
  if (typeof rawMessage !== 'string') return fallbackMessage;
  const trimmed = rawMessage.trim();
  if (!trimmed) return fallbackMessage;
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return fallbackMessage;
  if (UNSAFE_ERROR_PATTERN.test(trimmed)) return fallbackMessage;
  return trimmed;
}

export function getSafeSuperadminGymsDirectoryErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof Error && error.name.endsWith('FormApiError')) {
    const candidate = error as Partial<SuperadminGymsDirectoryFormApiError>;
    return sanitizeSuperadminGymsDirectoryErrorMessage(candidate.message, candidate.statusCode, fallbackMessage);
  }
  return fallbackMessage;
}

export function createSuperadminGymsDirectoryFormApiError(
  response: unknown,
  fallbackMessage = 'The request could not be completed.',
): SuperadminGymsDirectoryFormApiError {
  const record = response !== null && typeof response === 'object' ? (response as Record<string, unknown>) : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminGymsDirectoryErrorMessage(record.message, statusCode, fallbackMessage);
  const validationErrors = Array.isArray(record.validationErrors)
    ? (record.validationErrors.filter(
        (item): item is SuperadminGymsDirectoryValidationItem =>
          item !== null &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).field === 'string' &&
          typeof (item as Record<string, unknown>).message === 'string' &&
          Boolean(((item as Record<string, unknown>).field as string).trim()) &&
          Boolean(((item as Record<string, unknown>).message as string).trim()),
      ) as SuperadminGymsDirectoryValidationItem[])
    : [];
  const error = new Error(message) as SuperadminGymsDirectoryFormApiError;
  error.name = 'SuperadminGymsDirectoryFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminGymsDirectoryFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
  fallbackMessage = 'The request could not be completed.',
): number {
  const candidate =
    error !== null && typeof error === 'object' ? (error as Partial<SuperadminGymsDirectoryFormApiError>) : {};
  const items = Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    const safeFieldMessage = sanitizeSuperadminGymsDirectoryErrorMessage(
      item.message,
      candidate.statusCode,
      fallbackMessage,
    );
    setError(item.field as FieldPath<T>, { type: 'server', message: safeFieldMessage });
    mapped += 1;
  }
  if (mapped === 0) {
    const message = getSafeSuperadminGymsDirectoryErrorMessage(error, fallbackMessage);
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
