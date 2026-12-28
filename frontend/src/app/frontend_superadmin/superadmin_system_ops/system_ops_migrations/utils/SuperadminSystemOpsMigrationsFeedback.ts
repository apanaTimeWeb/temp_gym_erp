// RESPONSIBILITY: Provides feature-local HTTP status constants, session cache scoping, and safe error masking for system_ops_migrations.
export const SUPERADMIN_MIGRATIONS_HTTP_STATUS = Object.freeze({
  OK: 200,
  ACCEPTED: 202,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  CONFLICT: 409,
  LOCKED: 423,
  INTERNAL_SERVER_ERROR: 500,
} as const);

export interface SuperadminMigrationsScope {
  userId?: string;
  role?: string;
  tenantId?: string;
}

const UNSAFE_ERROR_PATTERN =
  /(select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|sql|postgres|prisma|sequelize|mongoose|stack\s*trace|\bat\s+\S+\s*\(|econnrefused|etimedout|internal server error|syntax error|unique constraint|foreign key|typeerror:|referenceerror:|cannot read propert|credential)/i;

/** Builds a stable session-scoped query key segment from verified identity without URL fallbacks. */
export function buildSuperadminMigrationsScopeKey(scope?: SuperadminMigrationsScope | null): string {
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unknown';
  const tenantId = scope?.tenantId?.trim() || 'global';
  return `${tenantId}:${role}:${userId}`;
}

/** Masks 5xx, SQL/ORM, stack-trace, and credential leakage before surfacing API error messages. */
export function sanitizeSuperadminMigrationsMessage(
  rawMessage: unknown,
  fallback: string,
  statusCode?: number,
): string {
  if (typeof statusCode === 'number' && statusCode >= SUPERADMIN_MIGRATIONS_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof rawMessage !== 'string') return fallback;
  const trimmed = rawMessage.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}
