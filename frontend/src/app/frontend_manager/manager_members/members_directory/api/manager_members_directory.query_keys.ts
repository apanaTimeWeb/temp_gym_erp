// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for Manager members directory.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across tenants, branches, users, resources, or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Normalizes missing `branchId` to `'all'` and missing `tenantId`/`userId` to `'anon'` when a scope object is supplied.
 */
export interface MemberQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: MemberQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.all;
  return [
    ...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

function requireMemberResourceId(memberId: string): string {
  if (!memberId.trim()) throw new Error('A non-empty member ID is required for this query key.');
  return memberId;
}

export const MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS = {
  all: ['manager_members'] as const,
  scopedAll: (scope?: MemberQueryTenantScope) => scopedPrefix(scope),
  list: <T extends object>(params: T, scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'list', params] as const,
  plansSnapshot: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'plans-snapshot'] as const,
  stats: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'stats'] as const,
  trainers: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'trainers'] as const,
  payments: (memberId: string, scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'payments', requireMemberResourceId(memberId)] as const,
  paymentsDisabled: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'payments', 'disabled'] as const,
  attendance: (memberId: string, scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'attendance', requireMemberResourceId(memberId)] as const,
  attendanceDisabled: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'attendance', 'disabled'] as const,
  detail: (memberId: string, scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'detail', requireMemberResourceId(memberId)] as const,
  detailDisabled: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'detail', 'disabled'] as const,
  workoutPlans: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'workout-plans'] as const,
  dietPlans: (scope?: MemberQueryTenantScope) => [...scopedPrefix(scope), 'diet-plans'] as const,
} as const;

/**
 * @description Checks whether a cached query key belongs to the active tenant/branch/user scope.
 * @dependencies Uses `scopedPrefix`.
 * @edge-case Returns false when `queryKey` is undefined or does not match every scoped segment.
 */
export function isSameMemberScope(
  queryKey: readonly unknown[] | undefined,
  scope: MemberQueryTenantScope,
): boolean {
  if (!queryKey) return false;
  const expected = scopedPrefix(scope);
  return expected.every((segment, index) => queryKey[index] === segment);
}

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerMembersDirectoryQueryKeys = MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS;
