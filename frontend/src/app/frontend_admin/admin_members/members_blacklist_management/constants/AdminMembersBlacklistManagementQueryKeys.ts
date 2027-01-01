// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminBlacklist Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_blacklist/blacklist_management/constants/AdminMembersBlacklistManagementQueryKeys.ts)

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export type AdminBlacklistTenantScope = { tenantId?: string; branchId?: string; role?: string; userId?: string };

export const ADMIN_BLACKLIST_QUERY_KEYS = {
  all: ['admin_blacklist'] as const,
  lists: () => [...ADMIN_BLACKLIST_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_BLACKLIST_QUERY_KEYS.lists() : [...ADMIN_BLACKLIST_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_BLACKLIST_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_BLACKLIST_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_BLACKLIST_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminBlacklistTenantScope, ...segments: readonly unknown[]) =>
    [
      ...ADMIN_BLACKLIST_QUERY_KEYS.all,
      {
        tenantId: scope.tenantId ?? 'anonymous',
        branchId: scope.branchId ?? 'all',
        role: scope.role ?? 'guest',
        userId: scope.userId ?? 'anonymous',
      },
      ...segments,
    ] as const,
};

/** Guards placeholderData so previous tenant, branch, role, or user cache entries never leak across switches. */
export function isSameBlacklistTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminBlacklistTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const previousScope = previousQueryKey[1];
  if (!previousScope || typeof previousScope !== 'object') return false;
  const candidate = previousScope as { tenantId?: unknown; branchId?: unknown; role?: unknown; userId?: unknown };
  return (
    candidate.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    candidate.branchId === (currentScope.branchId ?? 'all') &&
    candidate.role === (currentScope.role ?? 'guest') &&
    candidate.userId === (currentScope.userId ?? 'anonymous')
  );
}
