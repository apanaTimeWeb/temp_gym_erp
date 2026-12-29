// RESPONSIBILITY: Centralizes events, filter sentinels, limits, cache config, error codes, and safe messages for communication-notices-and-announcements (Rules 44, 50, 95, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const ANNOUNCEMENTS_AUDIT_ENTITY = 'ANNOUNCEMENT';

export const ANNOUNCEMENTS_EVENTS = {
  CREATED: EVENT_REGISTRY.ADMIN.COMM_ANNOUNCEMENT_CREATED,
  UPDATED: EVENT_REGISTRY.ADMIN.COMM_ANNOUNCEMENT_UPDATED,
  DELETED: EVENT_REGISTRY.ADMIN.COMM_ANNOUNCEMENT_DELETED,
  PIN_TOGGLED: EVENT_REGISTRY.ADMIN.COMM_ANNOUNCEMENT_PIN_TOGGLED,
} as const;

export const ANNOUNCEMENTS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10_000,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_TITLE_LENGTH: 160,
  MAX_BODY_LENGTH: 5000,
  MAX_SEARCH_LENGTH: 120,
  MAX_TARGET_BRANCHES: 50,
} as const;

export const ANNOUNCEMENTS_ALLOWED_AUDIENCES = ['ALL', 'MEMBERS', 'TRAINERS', 'STAFF'] as const;

export const ANNOUNCEMENTS_CACHE_CONFIG = {
  NAMESPACE: 'admin-comm-announcements',
  TTL_SECONDS: 45,
} as const;

export const ANNOUNCEMENTS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const ANNOUNCEMENTS_ERROR_CODES = {
  UNAUTHENTICATED: 'ANNOUNCEMENTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'ANNOUNCEMENTS.ID.INVALID',
  INVALID_CONTENT: 'ANNOUNCEMENTS.CONTENT.INVALID',
  INVALID_AUDIENCE: 'ANNOUNCEMENTS.AUDIENCE.FORBIDDEN',
  INVALID_DATES: 'ANNOUNCEMENTS.DATES.INVALID',
  BRANCH_NOT_FOUND: 'ANNOUNCEMENTS.BRANCH.NOT_FOUND',
  NOT_FOUND: 'ANNOUNCEMENTS.RECORD.NOT_FOUND',
  QUERY_FAILED: 'ANNOUNCEMENTS.QUERY.FAILED',
  MUTATION_FAILED: 'ANNOUNCEMENTS.MUTATION.FAILED',
} as const;

export const ANNOUNCEMENTS_MESSAGES = {
  LIST_FETCHED: 'Announcements fetched successfully.',
  KPIS_FETCHED: 'Announcement KPIs fetched successfully.',
  CREATED: 'Announcement created successfully.',
  UPDATED: 'Announcement updated successfully.',
  DELETED: 'Announcement deleted successfully.',
  PIN_TOGGLED: 'Announcement pin status updated successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage announcements.',
  ERR_INVALID_ID: 'Announcement or branch identifier must be a valid UUID.',
  ERR_INVALID_CONTENT: 'Announcement title and body cannot be empty after sanitization.',
  ERR_INVALID_AUDIENCE: 'Audience must include at least one allowed role (ALL, MEMBERS, TRAINERS, STAFF).',
  ERR_INVALID_DATES: 'Expiry date must be on or after the publish date.',
  ERR_BRANCH_NOT_FOUND: 'One or more target branches were not found for this gym.',
  ERR_NOT_FOUND: 'Announcement was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load announcements at this time.',
  ERR_MUTATION_FAILED: 'Unable to save announcement changes at this time.',
} as const;
