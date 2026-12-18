// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for the Manager profile module.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so profile caches remain isolated across accounts and tenants.
 * @dependencies Consumed by profile_and_security query and mutation hooks.
 * @edge-case Preserves root namespace ['manager_profile'] and normalizes nullable scope fields.
 */
export interface ProfileSecurityQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS = {
  all: ['manager_profile'] as const,
  scopedAll: (scope: ProfileSecurityQueryTenantScope = {}) =>
    ['manager_profile', 'scoped', scope.tenantId ?? null, scope.userId ?? null] as const,
  current: (scope: ProfileSecurityQueryTenantScope = {}) =>
    [...MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS.scopedAll(scope), 'current'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerProfileAndSecurityQueryKeys = MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS;
