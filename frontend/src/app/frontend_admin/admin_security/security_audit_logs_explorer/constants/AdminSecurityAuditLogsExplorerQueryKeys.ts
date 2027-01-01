// RESPONSIBILITY: Canonical TanStack Query key registry and tenant/user scope guard for Security Audit Logs Explorer.
// DATA FLOW: feature hook/API/component → stable scoped cache keys → isolated cache & placeholderData guard.

export interface AdminSecurityAuditLogsExplorerTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly role?: string;
  readonly userId?: string;
}

export function isSameAuditLogsTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminSecurityAuditLogsExplorerTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const prevScope = previousQueryKey[1];
  if (typeof prevScope !== 'object' || prevScope === null) return false;
  const candidate = prevScope as Partial<AdminSecurityAuditLogsExplorerTenantScope>;
  return (
    candidate.tenantId === currentScope.tenantId &&
    candidate.branchId === currentScope.branchId &&
    candidate.role === currentScope.role &&
    candidate.userId === currentScope.userId
  );
}

/**
 * Provides one stable, tenant/session-scoped cache-key construction surface with explicit list/detail/resource identity boundaries.
 * @remarks Every server-state consumer in this feature must import this registry rather than inventing literals.
 */
export const ADMIN_AUDIT_LOGS_QUERY_KEYS = {
  all: ['admin_audit_logs'] as const,
  scopedAll: (scope: string | AdminSecurityAuditLogsExplorerTenantScope) => [...ADMIN_AUDIT_LOGS_QUERY_KEYS.all, scope] as const,
  lists: (scope: string | AdminSecurityAuditLogsExplorerTenantScope) => [...ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (scope: string | AdminSecurityAuditLogsExplorerTenantScope, filters?: unknown) =>
    filters === undefined
      ? ADMIN_AUDIT_LOGS_QUERY_KEYS.lists(scope)
      : [...ADMIN_AUDIT_LOGS_QUERY_KEYS.lists(scope), filters] as const,
  details: (scope: string | AdminSecurityAuditLogsExplorerTenantScope) => [...ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
  detail: (scope: string | AdminSecurityAuditLogsExplorerTenantScope, id: string) => [...ADMIN_AUDIT_LOGS_QUERY_KEYS.details(scope), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_AUDIT_LOGS_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: string | AdminSecurityAuditLogsExplorerTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedAll(scope), ...segments] as const,
};
