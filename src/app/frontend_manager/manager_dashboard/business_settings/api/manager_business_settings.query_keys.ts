// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for business_settings.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so settings caches remain isolated across accounts and tenants.
 * @dependencies Consumed by business_settings query and mutation hooks.
 * @edge-case Preserves root namespace ['manager_settings'] and normalizes nullable scope fields.
 */
export interface BusinessSettingsQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_BUSINESS_SETTINGS_QUERY_KEYS = {
  all: ['manager_settings'] as const,
  scopedAll: (scope: BusinessSettingsQueryTenantScope = {}) =>
    ['manager_settings', 'scoped', scope.tenantId ?? null, scope.userId ?? null] as const,
  current: (scope: BusinessSettingsQueryTenantScope = {}) =>
    [...MANAGER_BUSINESS_SETTINGS_QUERY_KEYS.scopedAll(scope), 'current'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerBusinessSettingsQueryKeys = MANAGER_BUSINESS_SETTINGS_QUERY_KEYS;
