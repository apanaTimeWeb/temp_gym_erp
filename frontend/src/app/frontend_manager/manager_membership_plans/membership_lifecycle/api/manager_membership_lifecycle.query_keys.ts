// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for Manager membership lifecycle.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing `branchId` to `'all'` and missing `tenantId`/`userId` to `'anon'` when a scope object is supplied.
 */
export interface MembershipLifecycleQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: MembershipLifecycleQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS.all;
  return [
    ...MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

export const MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS = {
  all: ['manager_plans'] as const,
  scopedAll: (scope?: MembershipLifecycleQueryTenantScope) => scopedPrefix(scope),
  list: <T extends object>(params?: T, scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'list', params] as const,
  membershipOverview: (scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'membership-overview'] as const,
  detail: (id: string, scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
} as const;

/** Checks whether a cached query key belongs to the active tenant/branch/user scope. */
export function isSameMembershipLifecycleScope(
  queryKey: readonly unknown[] | undefined,
  scope: MembershipLifecycleQueryTenantScope,
): boolean {
  if (!queryKey) return false;
  const expected = scopedPrefix(scope);
  return expected.every((segment, index) => queryKey[index] === segment);
}

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerMembershipLifecycleQueryKeys = MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS;
