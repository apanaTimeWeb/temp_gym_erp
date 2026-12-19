/** Leaf-local typed preservation and safe mapping for backend 400 validation envelopes. */
import { StatusCodes } from 'http-status-codes';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bfrom\b|\bwhere\b|prisma|sequelize|postgres|mongodb|sqlite|sqlstate|econn|enotfound|etimedout|stack|at\s+\w+\s*\(|typeerror|referenceerror|syntaxerror|internal server error|exception|traceback|undefined\s+is\s+not|cannot\s+read\s+propert)/i;

/** Masks 5xx, empty, or SQL/ORM/stack error strings while preserving verified safe 4xx messages. */
export function sanitizeSuperadminPlatformConfigurationIntegrationsMessage(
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

export interface SuperadminPlatformConfigurationIntegrationsValidationItem { field: string; message: string }
export interface SuperadminPlatformConfigurationIntegrationsFormApiError extends Error {
  validationErrors: readonly SuperadminPlatformConfigurationIntegrationsValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function createSuperadminPlatformConfigurationIntegrationsFormApiError(response: unknown, fallbackMessage = 'The request could not be completed.'): SuperadminPlatformConfigurationIntegrationsFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminPlatformConfigurationIntegrationsMessage(record.message, statusCode, fallbackMessage);
  const validationErrors = Array.isArray(record.validationErrors)
    ? record.validationErrors.filter((item): item is SuperadminPlatformConfigurationIntegrationsValidationItem =>
        item !== null && typeof item === 'object' &&
        typeof (item as Record<string, unknown>).field === 'string' &&
        typeof (item as Record<string, unknown>).message === 'string' &&
        Boolean(((item as Record<string, unknown>).field as string).trim()) &&
        Boolean(((item as Record<string, unknown>).message as string).trim()),
      ) as SuperadminPlatformConfigurationIntegrationsValidationItem[]
    : [];
  const error = new Error(message) as SuperadminPlatformConfigurationIntegrationsFormApiError;
  error.name = 'SuperadminPlatformConfigurationIntegrationsFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminPlatformConfigurationIntegrationsManagementFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminPlatformConfigurationIntegrationsFormApiError>
    : {};
  const items = Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    const safeItemMessage = sanitizeSuperadminPlatformConfigurationIntegrationsMessage(item.message, candidate.statusCode);
    setError(item.field as FieldPath<T>, { type: 'server', message: safeItemMessage });
    mapped += 1;
  }
  if (mapped === 0) {
    const message = error instanceof Error && error.name.endsWith('FormApiError')
      ? sanitizeSuperadminPlatformConfigurationIntegrationsMessage(error.message, candidate.statusCode)
      : 'The request could not be completed.';
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
