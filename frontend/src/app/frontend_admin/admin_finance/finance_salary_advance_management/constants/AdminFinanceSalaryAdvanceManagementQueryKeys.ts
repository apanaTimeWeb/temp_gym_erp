// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminFinanceSalaryAdvanceManagement Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_salary_advance_management/constants/AdminFinanceSalaryAdvanceManagementQueryKeys.ts)

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export interface AdminFinanceSalaryAdvanceQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS = {
  all: ['admin_hr'] as const,
  lists: () => [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.lists() : [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminFinanceSalaryAdvanceQueryTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_QUERY_KEYS.all, { tenantId: scope.tenantId ?? 'anonymous', userId: scope.userId ?? 'anonymous' }, ...segments] as const,
};

/** Guards placeholderData so previous-tenant cache entries never flash across tenant or user switches. */
export function isSameSalaryAdvanceTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinanceSalaryAdvanceQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const previousScope = previousQueryKey[1];
  if (!previousScope || typeof previousScope !== 'object') return false;
  const scope = previousScope as { tenantId?: unknown; userId?: unknown };
  const expectedTenantId = currentScope.tenantId ?? 'anonymous';
  const expectedUserId = currentScope.userId ?? 'anonymous';
  return scope.tenantId === expectedTenantId && scope.userId === expectedUserId;
}
