// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminFinancePayrollManagement feature.
// DATA FLOW: feature hook/API/component → tenant-scoped cache keys → TanStack Query requests & isolation

export interface AdminFinancePayrollQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

/**
 * Provides one stable tenant-scoped cache-key construction surface.
 * @remarks Every server-state consumer in this feature must include tenant/user identity via scopedKey.
 */
export const ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS = {
  all: ['admin_hr'] as const,
  lists: () => [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) =>
    filters === undefined
      ? ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.lists()
      : [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminFinancePayrollQueryTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_FINANCE_PAYROLL_MANAGEMENT_QUERY_KEYS.all, { tenantId: scope.tenantId ?? 'anonymous', userId: scope.userId ?? 'anonymous' }, ...segments] as const,
};
