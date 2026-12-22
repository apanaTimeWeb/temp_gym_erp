// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for communications_churn_recovery.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so cache entries stay isolated across accounts and tenants.
 * @dependencies Consumed by communications_churn_recovery query and mutation hooks.
 * @edge-case Empty/null scope fields normalize safely to null inside cache keys.
 */
export interface ChurnRecoveryQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications', 'churn_recovery'] as const,
  scopedAll: (scope: ChurnRecoveryQueryTenantScope = {}) =>
    [
      'manager_communications',
      'churn_recovery',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  churnMembers: (scope: ChurnRecoveryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'churn', 'members'] as const,
  churnKpis: (scope: ChurnRecoveryQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'churn', 'kpis'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
