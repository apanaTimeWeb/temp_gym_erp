import { StatusCodes } from 'http-status-codes';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /(?:stack|trace|sql|prisma|postgres|mongodb|mongoose|sequelize|syntaxerror|typeerror|referenceerror|econnrefused|etimedout|enotfound|internal server|exception|at\s+\S+\s*\()/i;

/** Masks 5xx and internal infrastructure error messages before rendering in UI or toasts. */
export function sanitizeSuperadminBillingInvoicesMessage(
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

/** Generates an RFC-4122 UUIDv4 idempotency key with a crypto.getRandomValues fallback. */
export function createSuperadminBillingInvoicesIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Leaf-local typed preservation and safe mapping for backend 400 validation envelopes. */
export interface SuperadminBillingInvoicesManagementValidationItem { field: string; message: string }
export interface SuperadminBillingInvoicesManagementFormApiError extends Error {
  validationErrors: readonly SuperadminBillingInvoicesManagementValidationItem[];
  statusCode?: number;
  requestId?: string;
}

export function createSuperadminBillingInvoicesManagementFormApiError(response: unknown, fallbackMessage = 'The request could not be completed.'): SuperadminBillingInvoicesManagementFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const message = sanitizeSuperadminBillingInvoicesMessage(record.message, statusCode, fallbackMessage);
  const validationErrors = statusCode !== undefined && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR
    ? []
    : Array.isArray(record.validationErrors)
      ? record.validationErrors.filter((item): item is SuperadminBillingInvoicesManagementValidationItem =>
          item !== null && typeof item === 'object' &&
          typeof (item as Record<string, unknown>).field === 'string' &&
          typeof (item as Record<string, unknown>).message === 'string' &&
          Boolean(((item as Record<string, unknown>).field as string).trim()) &&
          Boolean(((item as Record<string, unknown>).message as string).trim()),
        ) as SuperadminBillingInvoicesManagementValidationItem[]
      : [];
  const error = new Error(message) as SuperadminBillingInvoicesManagementFormApiError;
  error.name = 'SuperadminBillingInvoicesManagementFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminBillingInvoicesManagementFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
  fallbackMessage = 'The request could not be completed.',
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminBillingInvoicesManagementFormApiError>
    : {};
  const isServerFailure = typeof candidate.statusCode === 'number' && candidate.statusCode >= StatusCodes.INTERNAL_SERVER_ERROR;
  const items = !isServerFailure && Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    setError(item.field as FieldPath<T>, { type: 'server', message: sanitizeSuperadminBillingInvoicesMessage(item.message, candidate.statusCode, fallbackMessage) });
    mapped += 1;
  }
  if (mapped === 0) {
    const rawMessage = error instanceof Error && error.name.endsWith('FormApiError')
      ? error.message
      : undefined;
    const message = sanitizeSuperadminBillingInvoicesMessage(rawMessage, candidate.statusCode, fallbackMessage);
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
