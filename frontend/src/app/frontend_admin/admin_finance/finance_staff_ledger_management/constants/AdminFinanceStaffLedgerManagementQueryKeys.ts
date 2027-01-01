// RESPONSIBILITY: Canonical TanStack Query key registry for the AdminFinanceStaffLedgerManagement Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_finance/finance_staff_ledger_management/constants/AdminFinanceStaffLedgerManagementQueryKeys.ts)

export interface AdminFinanceStaffLedgerQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  role?: string;
  userId?: string;
}

/**
 * Provides one stable cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS = {
  all: ['admin_hr'] as const,
  lists: () => [...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: unknown) => filters === undefined ? ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.lists() : [...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.lists(), filters] as const,
  details: () => [...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.details(), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: AdminFinanceStaffLedgerQueryTenantScope, ...segments: readonly unknown[]) => [
    ...ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_QUERY_KEYS.all,
    scope.tenantId ?? 'default',
    scope.branchId ?? 'all',
    scope.role ?? 'admin',
    scope.userId ?? 'anonymous',
    ...segments,
  ] as const,
};

/** Guards placeholderData so previous tenant, branch, role, or user cache entries never flash across switches. */
export function isSameStaffLedgerTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinanceStaffLedgerQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 5) return false;
  return (
    previousQueryKey[1] === (currentScope.tenantId ?? 'default') &&
    previousQueryKey[2] === (currentScope.branchId ?? 'all') &&
    previousQueryKey[3] === (currentScope.role ?? 'admin') &&
    previousQueryKey[4] === (currentScope.userId ?? 'anonymous')
  );
}
