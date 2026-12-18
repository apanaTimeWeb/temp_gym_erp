// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for communications_history.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so campaign history and KPI caches never collide across accounts.
 * @dependencies Consumed by communications_history query and invalidation hooks.
 * @edge-case Preserves stable root namespace ['manager_communications'] and normalizes nullable tenant/user scope fields.
 */
export interface HistoryQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications'] as const,
  scopedAll: (scope: HistoryQueryTenantScope = {}) =>
    ['manager_communications', 'history', scope.tenantId ?? null, scope.userId ?? null] as const,
  campaigns: <T extends object>(params: T, scope: HistoryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'campaigns', params] as const,
  kpis: (scope: HistoryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'kpis'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
