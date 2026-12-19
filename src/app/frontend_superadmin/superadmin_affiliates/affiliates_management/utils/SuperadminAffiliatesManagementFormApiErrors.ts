/** Leaf-local typed preservation and safe mapping for backend 400 validation envelopes. */
import { StatusCodes } from 'http-status-codes';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /(?:stack|trace|sql|prisma|postgres|mongodb|mongoose|sequelize|syntaxerror|typeerror|referenceerror|econnrefused|etimedout|enotfound|internal server|exception|at\s+\S+\s*\()/i;

/** Masks 5xx and internal infrastructure error messages before rendering in UI or toasts. */
export function sanitizeSuperadminAffiliatesMessage(
  message: unknown,
  statusCode: number | undefined,
  fallback: string,
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export interface SuperadminAffiliatesValidationItem { field: string; message: string }
export interface SuperadminAffiliatesFormApiError extends Error {
  validationErrors: readonly SuperadminAffiliatesValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function createSuperadminAffiliatesFormApiError(response: unknown, fallbackMessage = 'The request could not be completed.'): SuperadminAffiliatesFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminAffiliatesMessage(record.message, statusCode, fallbackMessage);
  const validationErrors = statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR
    ? []
    : Array.isArray(record.validationErrors)
      ? record.validationErrors.filter((item): item is SuperadminAffiliatesValidationItem =>
          item !== null && typeof item === 'object' &&
          typeof (item as Record<string, unknown>).field === 'string' &&
          typeof (item as Record<string, unknown>).message === 'string' &&
          Boolean(((item as Record<string, unknown>).field as string).trim()) &&
          Boolean(((item as Record<string, unknown>).message as string).trim()),
        ) as SuperadminAffiliatesValidationItem[]
      : [];
  const error = new Error(message) as SuperadminAffiliatesFormApiError;
  error.name = 'SuperadminAffiliatesFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminAffiliatesManagementFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
  fallbackMessage = 'The request could not be completed.',
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminAffiliatesFormApiError>
    : {};
  const isServerFailure = typeof candidate.statusCode === 'number' && candidate.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR;
  const items = !isServerFailure && Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    setError(item.field as FieldPath<T>, {
      type: 'server',
      message: sanitizeSuperadminAffiliatesMessage(item.message, candidate.statusCode, fallbackMessage),
    });
    mapped += 1;
  }
  if (mapped === 0) {
    const rawMessage = error instanceof Error && error.name.endsWith('FormApiError')
      ? error.message
      : undefined;
    const message = sanitizeSuperadminAffiliatesMessage(rawMessage, candidate.statusCode, fallbackMessage);
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
