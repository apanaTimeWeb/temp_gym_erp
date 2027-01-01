// RESPONSIBILITY: Sanitizes API failure messages before UI rendering to prevent 5xx/SQL/stack leaks.
import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(\bSELECT\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b|\bDROP\b|\bALTER\b|prisma|sequelize|typeorm|postgres|mysql|sqlite|mongo|econnreset|econnrefused|etimedout|stack\s*trace|syntax\s*error|internal\s*exception|\bat\s+\w+\s*\()/i;

/**
 * Masks server 5xx failures and technical/SQL/stack error text with a safe localized fallback.
 */
export function sanitizeSuperadminAnalyticsReportsCancellationsMessage(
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
