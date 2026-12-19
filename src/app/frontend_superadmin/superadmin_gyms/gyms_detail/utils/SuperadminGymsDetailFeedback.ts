import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /\b(TypeError|ReferenceError|SyntaxError|RangeError|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|SQLSTATE|stack\s*trace)\b|\bat\s+\S+\s*\(/i;

export interface SuperadminGymsDetailFormApiError extends Error {
  statusCode?: number;
}

export function sanitizeSuperadminGymsDetailMessage(
  rawMessage: unknown,
  statusCode: number | undefined,
  fallback: string,
): string {
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed) return fallback;
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return fallback;
  if (UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export function createSuperadminGymsDetailFormApiError(
  response: { message?: unknown; statusCode?: number },
  fallback: string,
): SuperadminGymsDetailFormApiError {
  const safeMessage = sanitizeSuperadminGymsDetailMessage(response.message, response.statusCode, fallback);
  const error = new Error(safeMessage) as SuperadminGymsDetailFormApiError;
  error.name = 'SuperadminGymsDetailFormApiError';
  error.statusCode = response.statusCode;
  return error;
}

/** Surfaces verified safe domain feedback while masking 5xx and infrastructure exception details. */
export function resolveSuperadminGymsDetailFeedback(error: unknown, fallback: string): string {
  if (error instanceof Error && error.name.endsWith('FormApiError')) {
    const candidate = error as Partial<SuperadminGymsDetailFormApiError>;
    return sanitizeSuperadminGymsDetailMessage(candidate.message, candidate.statusCode, fallback);
  }
  return fallback;
}
