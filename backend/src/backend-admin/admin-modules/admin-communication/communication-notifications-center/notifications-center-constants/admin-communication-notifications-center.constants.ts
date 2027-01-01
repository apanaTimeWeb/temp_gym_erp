// RESPONSIBILITY: Centralizes events, limits, cache config, error codes, and safe messages for communication-notifications-center (Rules 44, 50, 95, 106).
// FLOW: DTOs/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const NOTIFICATIONS_AUDIT_ENTITY = 'NOTIFICATION';

export const NOTIFICATIONS_EVENTS = {
  READ: EVENT_REGISTRY.ADMIN.COMM_NOTIFICATION_READ,
  READ_ALL: EVENT_REGISTRY.ADMIN.COMM_NOTIFICATION_READ_ALL,
} as const;

export const NOTIFICATIONS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10_000,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
} as const;

export const NOTIFICATIONS_CACHE_CONFIG = {
  NAMESPACE: 'admin-comm-notifications',
  TTL_SECONDS: 30,
} as const;

export const NOTIFICATIONS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const NOTIFICATIONS_ERROR_CODES = {
  UNAUTHENTICATED: 'NOTIFICATIONS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'NOTIFICATIONS.ID.INVALID',
  NOT_FOUND: 'NOTIFICATIONS.RECORD.NOT_FOUND',
  QUERY_FAILED: 'NOTIFICATIONS.QUERY.FAILED',
  MUTATION_FAILED: 'NOTIFICATIONS.MUTATION.FAILED',
} as const;

export const NOTIFICATIONS_MESSAGES = {
  LIST_FETCHED: 'Notifications fetched successfully.',
  MARKED_READ: 'Notification marked as read.',
  ALL_MARKED_READ: 'All notifications marked as read.',
  ERR_UNAUTHENTICATED: 'Authentication required to access notifications.',
  ERR_INVALID_ID: 'Notification or branch identifier must be a valid UUID.',
  ERR_NOT_FOUND: 'Notification was not found for this user and gym.',
  ERR_QUERY_FAILED: 'Unable to load notifications at this time.',
  ERR_MUTATION_FAILED: 'Unable to update notification read status at this time.',
} as const;
