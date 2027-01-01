// RESPONSIBILITY: Tenant-, branch-, and user-scoped TanStack Query key factory for Manager Support Tickets.

export interface SupportTicketsQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_SUPPORT_TICKETS_QUERY_KEYS = {
  all: ['manager', 'support-tickets'] as const,
  scopedAll: (scope: SupportTicketsQueryTenantScope = {}) =>
    [
      'manager',
      'support-tickets',
      'scoped',
      scope.tenantId ?? null,
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  list: (status?: string, category?: string, scope: SupportTicketsQueryTenantScope = {}) =>
    [...MANAGER_SUPPORT_TICKETS_QUERY_KEYS.scopedAll(scope), 'list', { status, category }] as const,
  kpis: (scope: SupportTicketsQueryTenantScope = {}) =>
    [...MANAGER_SUPPORT_TICKETS_QUERY_KEYS.scopedAll(scope), 'kpis'] as const,
  detail: (id: string, scope: SupportTicketsQueryTenantScope = {}) =>
    [...MANAGER_SUPPORT_TICKETS_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
} as const;

export const ManagerSupportTicketsQueryKeys = MANAGER_SUPPORT_TICKETS_QUERY_KEYS;
