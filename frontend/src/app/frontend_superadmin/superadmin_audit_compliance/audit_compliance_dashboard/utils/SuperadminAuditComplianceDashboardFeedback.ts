import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(\bSELECT\b|\bINSERT\b|\bUPDATE\b|\bDELETE\b|\bDROP\b|\bALTER\b|prisma|sequelize|typeorm|postgres|mysql|sqlite|mongo|econnreset|econnrefused|etimedout|stack\s*trace|syntax\s*error|internal\s*exception|\bat\s+\w+\s*\()/i;

/** Domain error class distinguishing verified safe 4xx responses from 5xx/network faults. */
export class SuperadminAuditComplianceDashboardDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminAuditComplianceDashboardDomainError';
    this.statusCode = statusCode;
  }
}

/** Masks 5xx, empty, and SQL/ORM/stack-trace strings while preserving safe 4xx domain messages. */
export function sanitizeSuperadminAuditComplianceMessage(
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

/** Surfaces verified safe 4xx domain feedback while mapping 5xx/SQL/infra faults to localized fallback. */
export function resolveSuperadminAuditComplianceDashboardFeedback(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof SuperadminAuditComplianceDashboardDomainError) {
    return sanitizeSuperadminAuditComplianceMessage(error.message, error.statusCode, fallback);
  }
  return fallback;
}
