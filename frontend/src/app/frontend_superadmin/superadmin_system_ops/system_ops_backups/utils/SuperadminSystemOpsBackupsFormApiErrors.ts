/** Leaf-local typed preservation, session-scope helpers, and safe masking for backend error envelopes. */
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

export const SUPERADMIN_BACKUPS_HTTP_STATUS = Object.freeze({
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const);

export interface SuperadminBackupsScope {
  userId?: string;
  role?: string;
  tenantId?: string;
}

const UNSAFE_ERROR_PATTERN =
  /(select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|sql|postgres|prisma|sequelize|mongoose|stack\s*trace|\bat\s+\S+\s*\(|econnrefused|etimedout|internal server error|syntax error|unique constraint|foreign key|typeerror:|referenceerror:|cannot read propert|credential)/i;

export function buildSuperadminBackupsScopeKey(scope?: SuperadminBackupsScope | null): string {
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unknown';
  const tenantId = scope?.tenantId?.trim() || 'global';
  return `${tenantId}:${role}:${userId}`;
}

export function sanitizeSuperadminBackupsMessage(
  rawMessage: unknown,
  fallback = 'The request could not be completed.',
  statusCode?: number,
): string {
  if (typeof statusCode === 'number' && statusCode >= SUPERADMIN_BACKUPS_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export interface SuperadminSystemOpsBackupsValidationItem { field: string; message: string }
export interface SuperadminSystemOpsBackupsFormApiError extends Error {
  validationErrors: readonly SuperadminSystemOpsBackupsValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function createSuperadminSystemOpsBackupsFormApiError(response: unknown, fallbackMessage = 'The request could not be completed.'): SuperadminSystemOpsBackupsFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminBackupsMessage(record.message, fallbackMessage, statusCode);
  const validationErrors = statusCode !== undefined && statusCode >= SUPERADMIN_BACKUPS_HTTP_STATUS.INTERNAL_SERVER_ERROR
    ? []
    : Array.isArray(record.validationErrors)
      ? record.validationErrors.filter((item): item is SuperadminSystemOpsBackupsValidationItem =>
          item !== null && typeof item === 'object' &&
          typeof (item as Record<string, unknown>).field === 'string' &&
          typeof (item as Record<string, unknown>).message === 'string' &&
          Boolean(((item as Record<string, unknown>).field as string).trim()) &&
          Boolean(((item as Record<string, unknown>).message as string).trim()) &&
          !UNSAFE_ERROR_PATTERN.test((item as Record<string, unknown>).message as string),
        ) as SuperadminSystemOpsBackupsValidationItem[]
      : [];
  const error = new Error(message) as SuperadminSystemOpsBackupsFormApiError;
  error.name = 'SuperadminSystemOpsBackupsFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminSystemOpsBackupsFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
  fallbackMessage = 'The request could not be completed.',
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminSystemOpsBackupsFormApiError>
    : {};
  const items = Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    setError(item.field as FieldPath<T>, {
      type: 'server',
      message: sanitizeSuperadminBackupsMessage(item.message, fallbackMessage, candidate.statusCode),
    });
    mapped += 1;
  }
  if (mapped === 0) {
    const message = error instanceof Error && error.name.endsWith('FormApiError')
      ? sanitizeSuperadminBackupsMessage(error.message, fallbackMessage, candidate.statusCode)
      : fallbackMessage;
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
