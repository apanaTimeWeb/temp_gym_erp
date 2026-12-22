// RESPONSIBILITY: Canonical tenant-scoped TanStack Query key registry for gyms_comparison.
// DATA FLOW: Comparison hooks -> stable tenant/branch/role-isolated query keys.

import type { AdminGymsComparisonQueryTenantScope } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

export const ADMIN_GYMS_COMPARISON_QUERY_KEYS = {
  all: ['admin_gyms_comparison'] as const,
  scopedKey: (scope: AdminGymsComparisonQueryTenantScope, ...segments: readonly unknown[]) => [
    ...ADMIN_GYMS_COMPARISON_QUERY_KEYS.all,
    scope.tenantId ?? 'default',
    scope.branchId ?? 'all',
    scope.role ?? 'admin',
    scope.userId ?? 'anonymous',
    ...segments,
  ] as const,
};

/** Guards placeholderData so previous tenant, branch, role, or user cache entries never flash across switches. */
export function isSameGymsComparisonTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminGymsComparisonQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 5) return false;
  return (
    previousQueryKey[1] === (currentScope.tenantId ?? 'default') &&
    previousQueryKey[2] === (currentScope.branchId ?? 'all') &&
    previousQueryKey[3] === (currentScope.role ?? 'admin') &&
    previousQueryKey[4] === (currentScope.userId ?? 'anonymous')
  );
}
