// RESPONSIBILITY: Module-local constants, error codes, i18n keys, cache config & bounds for pt-assignments (Rules 0H, 5, 107).
// FLOW: Shared strictly within manager-schedule-personal-training/pt-assignments.

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const PT_ASSIGNMENT_AUDIT_ENTITY = 'pt_assignment' as const;

/** Safe public message keys for successful mutations. */
export const PT_ASSIGNMENT_MESSAGES = {
  CREATED: 'Trainer assigned successfully.',
  SESSION_COMPLETED: 'Session marked as complete.',
} as const;

/** Stable domain error codes matching DOMAIN.ENTITY.REASON taxonomy (Rule 5). */
export const PT_ASSIGNMENT_ERROR_CODES = {
  UNAUTHENTICATED: 'PT.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PT.ASSIGNMENT.INVALID_ID',
  NOT_FOUND: 'PT.ASSIGNMENT.NOT_FOUND',
  MEMBER_NOT_FOUND: 'PT.MEMBER.NOT_FOUND',
  MEMBER_BLACKLISTED: 'PT.MEMBER.BLACKLISTED',
  TRAINER_NOT_FOUND: 'PT.TRAINER.NOT_FOUND',
  TRAINER_INACTIVE: 'PT.TRAINER.INACTIVE',
  PACKAGE_NOT_FOUND: 'PT.PACKAGE.NOT_FOUND',
  NOT_ACTIVE: 'PT.ASSIGNMENT.NOT_ACTIVE',
  NO_SESSIONS_REMAINING: 'PT.ASSIGNMENT.NO_SESSIONS_REMAINING',
  QUERY_FAILED: 'PT.ASSIGNMENT.QUERY_FAILED',
  MUTATION_FAILED: 'PT.ASSIGNMENT.MUTATION_FAILED',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const PT_ASSIGNMENT_I18N_KEYS = {
  UNAUTHENTICATED: 'pt_assignments.errors.unauthenticated',
  INVALID_ID: 'pt_assignments.errors.invalid_id',
  NOT_FOUND: 'pt_assignments.errors.not_found',
  MEMBER_NOT_FOUND: 'pt_assignments.errors.member_not_found',
  MEMBER_BLACKLISTED: 'pt_assignments.errors.member_blacklisted',
  TRAINER_NOT_FOUND: 'pt_assignments.errors.trainer_not_found',
  TRAINER_INACTIVE: 'pt_assignments.errors.trainer_inactive',
  PACKAGE_NOT_FOUND: 'pt_assignments.errors.package_not_found',
  NOT_ACTIVE: 'pt_assignments.errors.not_active',
  NO_SESSIONS_REMAINING: 'pt_assignments.errors.no_sessions_remaining',
  QUERY_FAILED: 'pt_assignments.errors.query_failed',
  MUTATION_FAILED: 'pt_assignments.errors.mutation_failed',
} as const;

/** Canonical validation regex patterns. */
export const PT_ASSIGNMENT_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

/** Thresholds & defaults for PT operations. */
export const PT_ASSIGNMENT_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
  EXPIRING_SOON_DAYS: 7,
  FULLY_BOOKED_CLIENT_THRESHOLD: 15,
} as const;

/** Default ISO-4217 currency code (Rule 109). */
export const PT_DEFAULT_CURRENCY = 'INR' as const;

/** Redis cache namespace & version-token config (branch-scoped, post-commit bump — Rule 106). */
export const PT_ASSIGNMENT_CACHE_CONFIG = {
  NAMESPACE: 'manager:pt-assignments',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
