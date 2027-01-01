// RESPONSIBILITY: Defines constants, limits, sort allowlists, cache config, error codes, and messages for grievance-resolution (Rules 5, 46, 95).
// FLOW: grievance-resolution DTOs, services, repos, and exceptions -> single source of module constants.

import { GrievanceStatus } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

/** Filter option accepting ALL alongside persisted GrievanceStatus enum labels. */
export enum GrievanceStatusFilter {
  ALL = 'ALL',
  OPEN = 'OPEN',
  RESOLVING = 'RESOLVING',
  INVESTIGATING = 'INVESTIGATING',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Category filter option accepting ALL alongside persisted GrievanceCategory enum labels. */
export enum GrievanceCategoryFilter {
  ALL = 'ALL',
  HYGIENE = 'HYGIENE',
  STAFF_BEHAVIOUR = 'STAFF_BEHAVIOUR',
  EQUIPMENT = 'EQUIPMENT',
  OTHER = 'OTHER',
}

/** Date preset filters aligned 1:1 with frontend GRIEVANCE_DATE_FILTER_OPTIONS. */
export enum GrievanceDateFilter {
  ALL = 'all',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  THIS_YEAR = 'this_year',
}

/** Statuses permitted to transition to CLOSED via POST /:id/resolve. */
export const RESOLVABLE_GRIEVANCE_STATUSES: readonly GrievanceStatus[] = [
  GrievanceStatus.OPEN,
  GrievanceStatus.RESOLVING,
  GrievanceStatus.INVESTIGATING,
] as const;

/** Statuses considered terminal for edit/re-open protection. */
export const TERMINAL_GRIEVANCE_STATUSES: readonly GrievanceStatus[] = [
  GrievanceStatus.CLOSED,
  GrievanceStatus.RESOLVED,
] as const;

/** Strict allowlist mapping API sortBy keys to SQL column expressions. */
export const GRIEVANCE_SORT_COLUMN_MAP: Record<string, string> = {
  loggedAt: 'g."created_at"',
  createdAt: 'g."created_at"',
  updatedAt: 'g."updated_at"',
  memberName: 'g."member_name"',
  status: 'g."status"',
  category: 'g."category"',
  resolvedAt: 'g."resolved_at"',
};

/** Input bounds mirroring frontend Zod schemas 1:1. */
export const GRIEVANCE_LIMITS = {
  MIN_TEXT_LENGTH: 1,
  MAX_MEMBER_NAME_LENGTH: 120,
  MAX_SUBJECT_LENGTH: 160,
  MAX_ISSUE_LENGTH: 2000,
  MAX_RESOLUTION_NOTE_LENGTH: 2000,
  MAX_SEARCH_LENGTH: 120,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

/** Shared validation regex patterns. */
export const GRIEVANCE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

/** Redis cache namespace & TTL settings. */
export const GRIEVANCE_CACHE_CONFIG = {
  NAMESPACE: 'manager-grievance-resolution',
  STATS_PREFIX: 'stats',
  STATS_VERSION_KEY: 'stats:ver',
  TTL_SECONDS: 45,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const GRIEVANCE_AUDIT_ENTITY = 'grievance';

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const GRIEVANCE_ERROR_CODES = {
  UNAUTHENTICATED: 'GRIEVANCES.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'GRIEVANCES.TICKET.INVALID_ID',
  EMPTY_UPDATE: 'GRIEVANCES.TICKET.EMPTY_UPDATE',
  INVALID_DATE_RANGE: 'GRIEVANCES.FILTER.INVALID_DATE_RANGE',
  NOT_FOUND: 'GRIEVANCES.TICKET.NOT_FOUND',
  MEMBER_NOT_FOUND: 'GRIEVANCES.MEMBER.NOT_FOUND',
  ALREADY_CLOSED: 'GRIEVANCES.TICKET.ALREADY_CLOSED',
  INVALID_STATUS_TRANSITION: 'GRIEVANCES.TICKET.INVALID_STATUS_TRANSITION',
  QUERY_FAILED: 'GRIEVANCES.TICKET.QUERY_FAILED',
  MUTATION_FAILED: 'GRIEVANCES.TICKET.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const GRIEVANCE_MESSAGES = {
  CREATED: 'Grievance ticket logged successfully.',
  UPDATED: 'Grievance ticket updated successfully.',
  RESOLVED: 'Grievance ticket resolved and closed successfully.',
  DELETED: 'Grievance ticket deleted successfully.',
} as const;
