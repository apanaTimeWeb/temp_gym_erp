// RESPONSIBILITY: Sanitizes error messages for UI display, masking 5xx, stack traces, HTML, scripts, and SQL details.
// DATA FLOW: caught error → getSafeHrPerformanceErrorMessage → plain-text 4xx message or fallback.

import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(<[^>]*>|javascript:|SELECT\s+|INSERT\s+|UPDATE\s+|DELETE\s+|DROP\s+|ALTER\s+|TRUNCATE\s+|UNION\s+|SQLSTATE|postgres|prisma|sequelize|stack\s*trace|\bat\s+\S+\s*\(|TypeError:|ReferenceError:|SyntaxError:|RangeError:|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|\/node_modules\/)/i;

const MAX_SAFE_MESSAGE_LENGTH = 200;

/**
 * Returns a plain-text client-error (4xx) message when safe, otherwise returns the supplied fallback.
 * Never exposes 5xx server internals, SQL fragments, HTML markup, script schemes, or stack traces.
 */
export function getSafeHrPerformanceErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  const candidate = error as { statusCode?: unknown; status?: unknown; message?: unknown };
  const rawStatus = typeof candidate.statusCode === 'number'
    ? candidate.statusCode
    : typeof candidate.status === 'number'
      ? candidate.status
      : undefined;
  if (rawStatus === undefined || rawStatus < StatusCodes.BAD_REQUEST || rawStatus >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof candidate.message !== 'string') return fallback;
  const trimmed = candidate.message.trim();
  if (!trimmed || trimmed.length > MAX_SAFE_MESSAGE_LENGTH) return fallback;
  if (UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Checks whether an unknown thrown error carries an explicit numeric HTTP 403 Forbidden status.
 * Never infers authorization status from error message text.
 */
export function isForbiddenStatusError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { status?: unknown; statusCode?: unknown; response?: { status?: unknown } };
  return (
    candidate.status === StatusCodes.FORBIDDEN ||
    candidate.statusCode === StatusCodes.FORBIDDEN ||
    candidate.response?.status === StatusCodes.FORBIDDEN
  );
}
