// RESPONSIBILITY: Defines constants, categories, limits, allowlists, cache config, error codes, and messages for support-tickets (Rules 5, 46, 95).
// FLOW: support-tickets DTOs, services, repos, and exceptions -> single source of module constants.

/** Exact categories aligned 1:1 with frontend TICKET_CATEGORIES. */
export const SUPPORT_TICKET_CATEGORIES = [
  'Technical Issue',
  'Billing & Subscription',
  'Equipment & Maintenance',
  'Staff & HR Policy',
  'General Inquiry',
  'Feature Request',
] as const;

export type SupportTicketCategory = (typeof SUPPORT_TICKET_CATEGORIES)[number];

/** Filter option accepting ALL alongside persisted BranchSupportStatus values. */
export enum SupportTicketStatusFilter {
  ALL = 'ALL',
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

/** Filter option accepting ALL alongside persisted BranchSupportPriority values. */
export enum SupportTicketPriorityFilter {
  ALL = 'ALL',
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/** Strict allowlist mapping API sortBy keys to SQL column expressions. */
export const SUPPORT_TICKET_SORT_COLUMN_MAP: Record<string, string> = {
  updatedAt: 's."updated_at"',
  createdAt: 's."created_at"',
  priority: 's."priority"',
  status: 's."status"',
  ticketNumber: 's."ticket_number"',
  category: 's."category"',
};

/** Input bounds mirroring frontend Zod schemas 1:1. */
export const SUPPORT_TICKET_LIMITS = {
  SUBJECT_MIN_LENGTH: 5,
  SUBJECT_MAX_LENGTH: 120,
  DESCRIPTION_MIN_LENGTH: 10,
  DESCRIPTION_MAX_LENGTH: 2000,
  REPLY_MIN_LENGTH: 2,
  REPLY_MAX_LENGTH: 1000,
  SEARCH_MAX_LENGTH: 120,
  MAX_MESSAGES_PER_TICKET: 500,
  DEFAULT_SENDER_NAME: 'Gym Manager',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
} as const;

/** Shared validation regex patterns. */
export const SUPPORT_TICKET_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

/** Redis cache namespace & TTL settings. */
export const SUPPORT_TICKET_CACHE_CONFIG = {
  NAMESPACE: 'manager-support-tickets',
  STATS_PREFIX: 'stats',
  STATS_VERSION_KEY: 'stats:ver',
  TTL_SECONDS: 45,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const SUPPORT_TICKET_AUDIT_ENTITY = 'support_ticket';

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const SUPPORT_TICKET_ERROR_CODES = {
  UNAUTHENTICATED: 'SUPPORT.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'SUPPORT.TICKET.INVALID_ID',
  INVALID_PAYLOAD: 'SUPPORT.TICKET.INVALID_PAYLOAD',
  NOT_FOUND: 'SUPPORT.TICKET.NOT_FOUND',
  CLOSED: 'SUPPORT.TICKET.CLOSED',
  MESSAGE_LIMIT_REACHED: 'SUPPORT.TICKET.MESSAGE_LIMIT_REACHED',
  QUERY_FAILED: 'SUPPORT.TICKET.QUERY_FAILED',
  MUTATION_FAILED: 'SUPPORT.TICKET.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const SUPPORT_TICKET_MESSAGES = {
  CREATED: 'Support ticket raised successfully.',
  REPLIED: 'Reply sent successfully.',
  UPDATED: 'Support ticket updated successfully.',
  DELETED: 'Support ticket deleted successfully.',
} as const;
