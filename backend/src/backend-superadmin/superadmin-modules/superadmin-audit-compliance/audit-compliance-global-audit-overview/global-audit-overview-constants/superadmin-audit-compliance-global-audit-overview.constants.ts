// RESPONSIBILITY: Local constants, filter allowlists, page bounds, error codes, and messages for global audit overview (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Service/Mapper/Exceptions -> local constants -> zero sibling imports.

/** Severity filter options matching frontend SUPERADMIN_AUDIT_SEVERITY_OPTIONS 1:1. */
export const GLOBAL_AUDIT_SEVERITY_FILTERS = ['ALL', 'INFO', 'WARNING', 'CRITICAL'] as const;
export type GlobalAuditSeverityFilter = (typeof GLOBAL_AUDIT_SEVERITY_FILTERS)[number];

/** Actor type filter options matching frontend SUPERADMIN_AUDIT_ACTOR_OPTIONS 1:1. */
export const GLOBAL_AUDIT_ACTOR_TYPE_FILTERS = ['ALL', 'SUPERADMIN', 'SYSTEM', 'TENANT'] as const;
export type GlobalAuditActorTypeFilter = (typeof GLOBAL_AUDIT_ACTOR_TYPE_FILTERS)[number];

/** Wire severity union matching frontend AuditLogSchema 1:1. */
export type GlobalAuditSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

/** Wire actor type union matching frontend AuditLogSchema 1:1. */
export type GlobalAuditActorType = 'SUPERADMIN' | 'SYSTEM' | 'TENANT';

/** Wire actor role union matching frontend AuditLogSchema 1:1. */
export type GlobalAuditActorRole = 'SUPERADMIN' | 'ADMIN' | 'STAFF' | 'MEMBER';

/** Pagination bounds preventing unbounded audit table reads. */
export const GLOBAL_AUDIT_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

/** Machine-readable error codes for audit-compliance-global-audit-overview (Rule 64). */
export const SUPERADMIN_GLOBAL_AUDIT_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
} as const;

/** Translation keys backed by global-audit-overview-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_GLOBAL_AUDIT_I18N_KEYS = {
  LOADED: 'messages.audit_compliance_global_audit_overview.loaded',
  UNAUTHENTICATED: 'errors.audit_compliance_global_audit_overview.unauthenticated',
} as const;

/** Canonical success message matching frontend contract. */
export const SUPERADMIN_GLOBAL_AUDIT_MESSAGES = {
  LOADED: 'Global audit logs loaded',
} as const;
