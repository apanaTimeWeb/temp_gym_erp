/** Leaf-local typed preservation, 5xx/SQL masking, and safe mapping for backend validation envelopes. */
import { StatusCodes } from 'http-status-codes';

import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';

const UNSAFE_ERROR_PATTERN =
  /(\bSELECT\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b|\bDROP\b|\bALTER\b|prisma|sequelize|typeorm|postgres|mysql|sqlite|mongo|econnreset|econnrefused|etimedout|stack\s*trace|syntax\s*error|internal\s*exception|\bat\s+\w+\s*\()/i;

export interface SuperadminCommunicationBroadcastsCampaignsValidationItem { field: string; message: string }
export interface SuperadminCommunicationBroadcastsCampaignsFormApiError extends Error {
  validationErrors: readonly SuperadminCommunicationBroadcastsCampaignsValidationItem[];
  statusCode?: number;
  requestId?: string;
}

/** Masks 5xx, empty, and SQL/ORM/stack-trace strings while preserving safe 4xx domain messages. */
export function sanitizeSuperadminCommunicationBroadcastsMessage(
  message: string | null | undefined,
  statusCode: number | undefined,
  fallback: string,
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  const trimmed = message?.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function createSuperadminCommunicationBroadcastsCampaignsFormApiError(
  response: unknown,
  fallbackMessage = 'The request could not be completed.',
): SuperadminCommunicationBroadcastsCampaignsFormApiError {
  const record = response !== null && typeof response === 'object'
    ? response as Record<string, unknown>
    : {};
  const statusCode = typeof record.statusCode === 'number' ? record.statusCode : undefined;
  const rawMessage = typeof record.message === 'string' ? record.message : undefined;
  const message = sanitizeSuperadminCommunicationBroadcastsMessage(rawMessage, statusCode, fallbackMessage);
  const validationErrors = Array.isArray(record.validationErrors)
    ? record.validationErrors.filter((item): item is SuperadminCommunicationBroadcastsCampaignsValidationItem =>
        item !== null && typeof item === 'object' &&
        typeof (item as Record<string, unknown>).field === 'string' &&
        typeof (item as Record<string, unknown>).message === 'string' &&
        Boolean(((item as Record<string, unknown>).field as string).trim()) &&
        Boolean(((item as Record<string, unknown>).message as string).trim()),
      ) as SuperadminCommunicationBroadcastsCampaignsValidationItem[]
    : [];
  const error = new Error(message) as SuperadminCommunicationBroadcastsCampaignsFormApiError;
  error.name = 'SuperadminCommunicationBroadcastsCampaignsFormApiError';
  error.validationErrors = validationErrors;
  error.statusCode = statusCode;
  error.requestId = typeof record.requestId === 'string' ? record.requestId : undefined;
  return error;
}

/** Only maps server field names that match an explicitly allowed form path. */
export function applySuperadminCommunicationBroadcastsCampaignsFormApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  allowedFields: readonly FieldPath<T>[],
): number {
  const candidate = error !== null && typeof error === 'object'
    ? error as Partial<SuperadminCommunicationBroadcastsCampaignsFormApiError>
    : {};
  const items = Array.isArray(candidate.validationErrors) ? candidate.validationErrors : [];
  let mapped = 0;
  for (const item of items) {
    if (!item || typeof item.field !== 'string' || typeof item.message !== 'string') continue;
    if (!(allowedFields as readonly string[]).includes(item.field)) continue;
    setError(item.field as FieldPath<T>, { type: 'server', message: item.message });
    mapped += 1;
  }
  if (mapped === 0) {
    const message = error instanceof Error && error.name.endsWith('FormApiError')
      ? sanitizeSuperadminCommunicationBroadcastsMessage(
          error.message,
          candidate.statusCode,
          'The request could not be completed.',
        )
      : 'The request could not be completed.';
    setError('root.server' as FieldPath<T>, { type: 'server', message });
  }
  return mapped;
}
