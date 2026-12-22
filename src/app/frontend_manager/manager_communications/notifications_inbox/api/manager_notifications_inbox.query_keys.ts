// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for notifications_inbox.
export interface NotificationsInboxQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS = {
  all: ['manager_notifications'] as const,
  scopedAll: (scope: NotificationsInboxQueryTenantScope = {}) =>
    [
      'manager_notifications',
      'inbox',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: <T extends object>(params: T, scope: NotificationsInboxQueryTenantScope = {}) =>
    [...MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  kpis: (scope: NotificationsInboxQueryTenantScope = {}) =>
    [...MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS.scopedAll(scope), 'kpis'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerNotificationsInboxQueryKeys = MANAGER_NOTIFICATIONS_INBOX_QUERY_KEYS;
