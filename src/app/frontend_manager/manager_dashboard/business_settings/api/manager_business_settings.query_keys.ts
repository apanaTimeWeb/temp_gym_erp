// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for business_settings.
export interface BusinessSettingsQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_BUSINESS_SETTINGS_QUERY_KEYS = {
  all: ['manager_settings'] as const,
  scopedAll: (scope: BusinessSettingsQueryTenantScope = {}) =>
    [
      'manager_settings',
      'scoped',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  current: (scope: BusinessSettingsQueryTenantScope = {}) =>
    [...MANAGER_BUSINESS_SETTINGS_QUERY_KEYS.scopedAll(scope), 'current'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerBusinessSettingsQueryKeys = MANAGER_BUSINESS_SETTINGS_QUERY_KEYS;
