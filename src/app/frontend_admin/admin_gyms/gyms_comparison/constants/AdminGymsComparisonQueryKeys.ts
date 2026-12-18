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
    ...segments,
  ] as const,
};
