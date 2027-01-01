// RESPONSIBILITY: Filters backend/application error messages to safe plain text, blocking 5xx internals, SQL, HTML, scripts, network errors, and stack traces.
// DATA FLOW: caught error → getSafeProfileErrorMessage → safe plain-text message or null.

import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(<[^>]*>|javascript:|SELECT\s+|INSERT\s+|UPDATE\s+|DELETE\s+|DROP\s+|ALTER\s+|TRUNCATE\s+|UNION\s+|SQLSTATE|postgres|prisma|sequelize|stack\s*trace|\bat\s+\S+\s*\(|TypeError:|ReferenceError:|SyntaxError:|RangeError:|Failed to fetch|NetworkError|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|\/node_modules\/)/i;

const MAX_SAFE_MESSAGE_LENGTH = 200;

/**
 * Returns a safe plain-text domain message when the error is a 4xx (or untagged) non-internal error.
 * Never exposes 5xx server internals, SQL fragments, HTML markup, script schemes, JS/network errors, or stacks.
 */
export function getSafeProfileErrorMessage(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as { statusCode?: unknown; status?: unknown; response?: { status?: unknown }; message?: unknown };
  const rawStatus =
    typeof candidate.statusCode === 'number'
      ? candidate.statusCode
      : typeof candidate.status === 'number'
        ? candidate.status
        : typeof candidate.response?.status === 'number'
          ? candidate.response.status
          : undefined;
  if (rawStatus !== undefined && rawStatus >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return null;
  }
  if (typeof candidate.message !== 'string') return null;
  const trimmed = candidate.message.trim();
  if (!trimmed || trimmed.length > MAX_SAFE_MESSAGE_LENGTH) return null;
  if (UNSAFE_ERROR_PATTERN.test(trimmed)) return null;
  return trimmed;
}
