/** Leaf-local typed preservation and safe sanitized mapping for backend 400 validation envelopes. */
import { StatusCodes } from 'http-status-codes';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bfrom\b|\bwhere\b|prisma|sequelize|postgres|mongodb|sqlite|sqlstate|econn|enotfound|etimedout|stack|at\s+\w+\s*\(|typeerror|referenceerror|syntaxerror|internal server error|exception|traceback|undefined\s+is\s+not|cannot\s+read\s+propert)/i;

/** Masks 5xx, empty, or SQL/ORM/stack error strings while preserving verified safe 4xx messages. */
export function sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(
  message: unknown,
  statusCode?: number,
  fallback = 'The request could not be completed.',
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export interface SuperadminPlatformConfigurationReleaseNotesValidationItem { field: string; message: string }
export interface SuperadminPlatformConfigurationReleaseNotesFormApiError extends Error {
  validationErrors: readonly SuperadminPlatformConfigurationReleaseNotesValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function createSuperadminPlatformConfigurationReleaseNotesFormApiError(
  response: unknown,
  fallbackMessage = 'The request could not be completed.',
): SuperadminPlatformConfigurationReleaseNotesFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(
    record.message,
    statusCode,
    fallbackMessage,
  );
  const validationErrors = Array.isArray(record.validationErrors)
    ? record.validationErrors
        .filter((item): item is SuperadminPlatformConfigurationReleaseNotesValidationItem =>
          item !== null && typeof item === 'object' &&
          typeof (item as Record<string, unknown>).field === 'string' &&
          typeof (item as Record<string, unknown>).message === 'string' &&
          Boolean(((item as Record<string, unknown>).field as string).trim()) &&
          Boolean(((item as Record<string, unknown>).message as string).trim()),
        )
        .map((item) => ({
          field: item.field,
          message: sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(item.message, statusCode, fallbackMessage),
        }))
    : [];
  const error = new Error(message) as SuperadminPlatformConfigurationReleaseNotesFormApiError;
  error.name = 'SuperadminPlatformConfigurationReleaseNotesFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminPlatformConfigurationReleaseNotesFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
  fallbackMessage = 'The request could not be completed.',
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminPlatformConfigurationReleaseNotesFormApiError>
    : {};
  const statusCode = typeof candidate.statusCode === 'number' ? candidate.statusCode : undefined;
  const items = Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    setError(item.field as FieldPath<T>, {
      type: 'server',
      message: sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(item.message, statusCode, fallbackMessage),
    });
    mapped += 1;
  }
  if (mapped === 0) {
    const message = error instanceof Error && error.name.endsWith('FormApiError')
      ? sanitizeSuperadminPlatformConfigurationReleaseNotesMessage(error.message, statusCode, fallbackMessage)
      : fallbackMessage;
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
