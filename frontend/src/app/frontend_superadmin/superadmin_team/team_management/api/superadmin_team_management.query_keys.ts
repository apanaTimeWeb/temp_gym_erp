/**
 * @description Canonical TanStack Query identity registry for superadmin_team_management.
 * @dependencies None.
 * @edge-case Scoped keys isolate server cache across authenticated tenant and user sessions.
 */
export interface SuperadminTeamManagementScope {
  tenantId?: string;
  userId?: string;
}

export const SUPERADMIN_TEAM_QUERY_KEYS = {
  all: ['superadmin_team'] as const,
  overview: ['superadmin_team', 'overview'] as const,
  scopedOverview: (scope: SuperadminTeamManagementScope) =>
    ['superadmin_team', scope.tenantId ?? 'platform', scope.userId ?? 'self', 'overview'] as const,
} as const;
