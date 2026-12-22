/**
 * @description Canonical TanStack Query key registry for superadmin_account_security.
 * @invariant Query identity preserves the owning sub-module and resource scope.
 */
export interface SuperadminAccountSecurityScope {
  tenantId?: string;
  userId?: string;
}

export const SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS = {
  all: ['superadmin_account_security', 'security'] as const,
  scoped: (scope: SuperadminAccountSecurityScope) =>
    ['superadmin_account_security', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'security'] as const,
} as const;
