// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for Manager referrals_rewards.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing `branchId` to `'all'` and missing `tenantId`/`userId` to `'anon'` when a scope object is supplied.
 */
export interface ReferralsQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ReferralsQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_REFERRALS_REWARDS_QUERY_KEYS.all;
  return [
    ...MANAGER_REFERRALS_REWARDS_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

export const MANAGER_REFERRALS_REWARDS_QUERY_KEYS = {
  all: ['manager_referrals'] as const,
  scopedAll: (scope?: ReferralsQueryTenantScope) => scopedPrefix(scope),
  kpis: (scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'kpis'] as const,
  list: <T extends object>(params?: T, scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'list', params] as const,
  stats: (scope?: ReferralsQueryTenantScope) => [...scopedPrefix(scope), 'stats'] as const,
} as const;

/** Checks whether a cached query key belongs to the active tenant/branch/user scope. */
export function isSameReferralsScope(
  queryKey: readonly unknown[] | undefined,
  scope: ReferralsQueryTenantScope,
): boolean {
  if (!queryKey) return false;
  const expected = scopedPrefix(scope);
  return expected.every((segment, index) => queryKey[index] === segment);
}

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerReferralsRewardsQueryKeys = MANAGER_REFERRALS_REWARDS_QUERY_KEYS;
