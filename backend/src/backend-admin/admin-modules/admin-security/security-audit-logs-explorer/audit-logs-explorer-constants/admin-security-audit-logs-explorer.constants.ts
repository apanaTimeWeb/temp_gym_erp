// RESPONSIBILITY: Centralizes cache config, limits, severity patterns, error codes, and safe messages for security-audit-logs-explorer.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const AUDIT_LOGS_CACHE = {
  NAMESPACE: 'admin_security_audit_logs',
  TTL_SECONDS: 30,
} as const;

export const AUDIT_LOGS_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_PAGE: 100_000,
  MAX_LIMIT: 100,
  MAX_ACTORS: 200,
  MAX_RANGE_DAYS: 366,
  MAX_FILTER_LEN: 128,
  MAX_REDACT_DEPTH: 6,
} as const;

export const AUDIT_LOGS_HIGH_ACTION_PATTERN =
  '(DELETE|REVOK|BAN|BLACKLIST|PASSWORD|PERM|SECURITY|FAIL|IMPERSONAT|ERASURE)';

export const AUDIT_LOGS_MEDIUM_ACTION_PATTERN =
  '(UPDATE|PATCH|RESET|REFUND|VOID|CANCEL|DISMISS|APPROVE|REJECT|TOGGLE)';

export const AUDIT_LOGS_ERROR_CODES = {
  UNAUTHENTICATED: 'AUDIT_LOGS.AUTH.UNAUTHENTICATED',
  INVALID_RANGE: 'AUDIT_LOGS.RANGE.INVALID',
  INVALID_ID: 'AUDIT_LOGS.ID.INVALID',
  NOT_FOUND: 'AUDIT_LOGS.LOG.NOT_FOUND',
  QUERY_FAILED: 'AUDIT_LOGS.QUERY.FAILED',
} as const;

export const AUDIT_LOGS_MESSAGES = {
  LIST_OK: 'Audit logs fetched successfully.',
  DETAIL_OK: 'Audit log detail fetched successfully.',
  KPIS_OK: 'Audit log KPIs fetched successfully.',
  ACTORS_OK: 'Audit log actors fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access audit logs.',
  ERR_INVALID_RANGE: 'Valid date range (YYYY-MM-DD, from <= to, max 366 days) is required.',
  ERR_INVALID_ID: 'Valid UUIDv4 audit log identifier is required.',
  ERR_NOT_FOUND: 'Audit log record was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load audit logs at this time.',
} as const;
