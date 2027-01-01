// RESPONSIBILITY: Defines feature-local constants and query-key contracts for hr_performance_analytics; it does not contain mutable server data.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_hr/hr_performance_analytics/constants/AdminHrPerformanceAnalyticsQueryKeys.ts)

export interface AdminHrPerformanceAnalyticsQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  role?: string;
  userId?: string;
}

export const ADMIN_HR_PERFORMANCE_QUERY_KEYS = {
  all: ['admin_hr_performance'] as const,
  list: (filters?: unknown) => filters === undefined ? ['admin_hr_performance', 'list'] as const : ['admin_hr_performance', 'list', filters] as const,
  key: (...segments: readonly unknown[]) => ['admin_hr_performance', ...segments] as const,
  scopedKey: (scope: AdminHrPerformanceAnalyticsQueryTenantScope, ...segments: readonly unknown[]) => [
    'admin_hr_performance',
    scope.tenantId ?? 'default',
    scope.branchId ?? 'all',
    scope.role ?? 'admin',
    scope.userId ?? 'anonymous',
    ...segments,
  ] as const,
};

/** Guards placeholderData so previous tenant, branch, role, or user cache entries never leak across switches. */
export function isSameHrPerformanceTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminHrPerformanceAnalyticsQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 5) return false;
  return (
    previousQueryKey[1] === (currentScope.tenantId ?? 'default') &&
    previousQueryKey[2] === (currentScope.branchId ?? 'all') &&
    previousQueryKey[3] === (currentScope.role ?? 'admin') &&
    previousQueryKey[4] === (currentScope.userId ?? 'anonymous')
  );
}
