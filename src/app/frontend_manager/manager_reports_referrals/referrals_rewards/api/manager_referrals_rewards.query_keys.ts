// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager referrals module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface ReferralsQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ReferralsQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_REFERRALS_REWARDS_QUERY_KEYS.all;
  return [...MANAGER_REFERRALS_REWARDS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_REFERRALS_REWARDS_QUERY_KEYS = {
  all: ['manager_referrals'] as const,
  scopedAll: (scope?: ReferralsQueryTenantScope) => scopedPrefix(scope),
  kpis: (scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'kpis'] as const,
  list: <T extends object>(params?: T, scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'list', params] as const,
  stats: (scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'stats'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerReferralsRewardsQueryKeys = MANAGER_REFERRALS_REWARDS_QUERY_KEYS;
