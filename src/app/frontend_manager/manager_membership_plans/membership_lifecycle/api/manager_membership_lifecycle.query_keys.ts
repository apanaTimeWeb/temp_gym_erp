// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager plans module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface MembershipLifecycleQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: MembershipLifecycleQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS.all;
  return [...MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS = {
  all: ['manager_plans'] as const,
  scopedAll: (scope?: MembershipLifecycleQueryTenantScope) => scopedPrefix(scope),
  list: <T extends object>(params?: T, scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'list', params] as const,
  membershipOverview: (scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'membership-overview'] as const,
  detail: (id: string, scope?: MembershipLifecycleQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerMembershipLifecycleQueryKeys = MANAGER_MEMBERSHIP_LIFECYCLE_QUERY_KEYS;
