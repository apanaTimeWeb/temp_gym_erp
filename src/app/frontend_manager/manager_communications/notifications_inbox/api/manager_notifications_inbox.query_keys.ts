// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for notifications_inbox.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so notification caches stay isolated across tenants and accounts.
 * @dependencies Consumed by notifications_inbox query and mutation hooks.
 * @edge-case Preserves root namespace ['manager_notifications'] and normalizes nullable scope fields.
 */
export interface NotificationsInboxQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS = {
  all: ['manager_notifications'] as const,
  scopedAll: (scope: NotificationsInboxQueryTenantScope = {}) =>
    ['manager_notifications', 'inbox', scope.tenantId ?? null, scope.userId ?? null] as const,
  list: <T extends object>(params: T, scope: NotificationsInboxQueryTenantScope = {}) =>
    [...MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  kpis: (scope: NotificationsInboxQueryTenantScope = {}) =>
    [...MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS.scopedAll(scope), 'kpis'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerNotificationsInboxQueryKeys = MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS;
