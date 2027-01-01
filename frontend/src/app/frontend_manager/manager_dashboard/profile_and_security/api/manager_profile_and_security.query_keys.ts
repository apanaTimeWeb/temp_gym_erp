// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for profile_and_security.
export interface ProfileSecurityQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS = {
  all: ['manager_profile'] as const,
  scopedAll: (scope: ProfileSecurityQueryTenantScope = {}) =>
    [
      'manager_profile',
      'scoped',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  current: (scope: ProfileSecurityQueryTenantScope = {}) =>
    [...MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS.scopedAll(scope), 'current'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerProfileAndSecurityQueryKeys = MANAGER_PROFILE_AND_SECURITY_QUERY_KEYS;
