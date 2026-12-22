// RESPONSIBILITY: Owns the canonical TanStack Query key registry for communications_automations with tenant/branch/user scope.
export interface AutomationsQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

function buildScopeKey(scope?: AutomationsQueryTenantScope) {
  if (!scope) return null;
  return {
    tenantId: scope.tenantId ?? null,
    branchId: scope.branchId ?? 'all',
    userId: scope.userId ?? 'anon',
  } as const;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications', 'automations'] as const,
  scopedAll: (scope?: AutomationsQueryTenantScope) =>
    scope
      ? (['manager_communications', 'automations', buildScopeKey(scope)] as const)
      : MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.all,
  automations: (scope?: AutomationsQueryTenantScope) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'list'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
