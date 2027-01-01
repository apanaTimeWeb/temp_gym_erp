// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for communications_history.
export interface HistoryQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications'] as const,
  scopedAll: (scope: HistoryQueryTenantScope = {}) =>
    [
      'manager_communications',
      'history',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  campaigns: <T extends object>(params: T, scope: HistoryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'campaigns', params] as const,
  kpis: (scope: HistoryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'kpis'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
