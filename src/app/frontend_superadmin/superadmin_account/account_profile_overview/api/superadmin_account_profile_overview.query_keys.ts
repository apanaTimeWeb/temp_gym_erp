/**
 * @description Canonical TanStack Query key registry for superadmin_account_profile_overview.
 * @invariant Query identity preserves the owning sub-module and resource scope.
 */
export interface SuperadminAccountProfileOverviewScope {
  tenantId?: string;
  userId?: string;
}

export const SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS = {
  all: ['superadmin_account_profile_overview', 'profile'] as const,
  scoped: (scope: SuperadminAccountProfileOverviewScope) =>
    ['superadmin_account_profile_overview', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'profile'] as const,
} as const;
