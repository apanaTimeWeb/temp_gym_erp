// RESPONSIBILITY: Provides feature-local session-scoped query key helpers and safe user-facing error sanitization for system_ops_jobs.
export const SUPERADMIN_JOBS_HTTP_STATUS = Object.freeze({
  OK: 200,
  UNAUTHORIZED: 401,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const);

export interface SuperadminJobsScope {
  userId?: string;
  role?: string;
  tenantId?: string;
}

const UNSAFE_ERROR_PATTERN =
  /(select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|sql|postgres|prisma|sequelize|mongoose|stack\s*trace|\bat\s+\S+\s*\(|econnrefused|etimedout|internal server error|syntax error|unique constraint|foreign key|typeerror:|referenceerror:|cannot read propert)/i;

/** Resolves a stable cache-isolation scope from the verified session identity without falling back to URL params. */
export function buildSuperadminJobsScopeKey(scope?: SuperadminJobsScope | null): string {
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unknown';
  const tenantId = scope?.tenantId?.trim() || 'global';
  return `${tenantId}:${role}:${userId}`;
}

/** Masks 5xx, SQL/ORM, and stack-trace leakage before surfacing API error messages to UI/error boundaries. */
export function sanitizeSuperadminJobsMessage(
  rawMessage: unknown,
  fallback: string,
  statusCode?: number,
): string {
  if (typeof statusCode === 'number' && statusCode >= SUPERADMIN_JOBS_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}
