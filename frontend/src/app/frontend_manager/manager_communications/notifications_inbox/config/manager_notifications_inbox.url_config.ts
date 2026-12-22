// RESPONSIBILITY: Owns strictly the route path and API endpoint prefixes owned by notifications_inbox.
/**
 * @description Canonical Manager notifications URL/API registry (Rule 11 strict 1:1 ownership).
 * @dependencies Consumed only by notifications_inbox API callers and navigation routes.
 * @edge-case Dynamic notification IDs are validated and URL-encoded so empty or traversal segments fail closed.
 */
function encodeManagerNotificationsInboxPathSegment(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') {
    throw new Error('Invalid route segment for notifications_inbox API URL');
  }
  return encodeURIComponent(trimmed);
}

const MANAGER_NOTIFICATIONS_INBOX_UI_HOME = '/frontend_manager/manager_communications/notifications_inbox' as const;
const MANAGER_NOTIFICATIONS_INBOX_API_BASE = '/api/v1/manager/notifications' as const;
const MANAGER_NOTIFICATIONS_INBOX_API_KPIS = '/api/v1/manager/notifications/kpis' as const;
const MANAGER_NOTIFICATIONS_INBOX_API_MARK_ALL_READ = '/api/v1/manager/notifications/read-all' as const;

export const MANAGER_NOTIFICATIONS_INBOX_ROUTES = {
  UI: {
    HOME: MANAGER_NOTIFICATIONS_INBOX_UI_HOME,
  },
  PATHS: {
    LEAF: MANAGER_NOTIFICATIONS_INBOX_UI_HOME,
  },
} as const;

export const MANAGER_NOTIFICATIONS_INBOX_API = {
  BASE: MANAGER_NOTIFICATIONS_INBOX_API_BASE,
  KPIS: MANAGER_NOTIFICATIONS_INBOX_API_KPIS,
  MARK_READ: (id: string) =>
    `/api/v1/manager/notifications/${encodeManagerNotificationsInboxPathSegment(id)}/read`,
  MARK_ALL_READ: MANAGER_NOTIFICATIONS_INBOX_API_MARK_ALL_READ,
  DELETE: (id: string) =>
    `/api/v1/manager/notifications/${encodeManagerNotificationsInboxPathSegment(id)}`,
} as const;
