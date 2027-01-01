// RESPONSIBILITY: Canonical TanStack Query key registry and tenant/user scope guard for Settings Management.
// DATA FLOW: feature hook/API/component → stable scoped cache keys → isolated cache invalidation.

export interface AdminSettingsManagementTenantScope {
  readonly tenantId?: string;
  readonly branchId?: string;
  readonly role?: string;
  readonly userId?: string;
}

export function isSameSettingsTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminSettingsManagementTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 2) return false;
  const prevScope = previousQueryKey[1];
  if (typeof prevScope !== 'object' || prevScope === null) return false;
  const candidate = prevScope as Partial<AdminSettingsManagementTenantScope>;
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
export const ADMIN_SETTINGS_QUERY_KEYS = {
  all: ['admin_settings'] as const,
  scopedAll: (scope: string | AdminSettingsManagementTenantScope) => [...ADMIN_SETTINGS_QUERY_KEYS.all, scope] as const,
  lists: (scope: string | AdminSettingsManagementTenantScope) => [...ADMIN_SETTINGS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
  list: (scope: string | AdminSettingsManagementTenantScope, filters?: unknown) =>
    filters === undefined
      ? ADMIN_SETTINGS_QUERY_KEYS.lists(scope)
      : [...ADMIN_SETTINGS_QUERY_KEYS.lists(scope), filters] as const,
  details: (scope: string | AdminSettingsManagementTenantScope) => [...ADMIN_SETTINGS_QUERY_KEYS.scopedAll(scope), 'detail'] as const,
  detail: (scope: string | AdminSettingsManagementTenantScope, id: string) => [...ADMIN_SETTINGS_QUERY_KEYS.details(scope), id] as const,
  key: (...segments: readonly unknown[]) => [...ADMIN_SETTINGS_QUERY_KEYS.all, ...segments] as const,
  scopedKey: (scope: string | AdminSettingsManagementTenantScope, ...segments: readonly unknown[]) =>
    [...ADMIN_SETTINGS_QUERY_KEYS.scopedAll(scope), ...segments] as const,
};
