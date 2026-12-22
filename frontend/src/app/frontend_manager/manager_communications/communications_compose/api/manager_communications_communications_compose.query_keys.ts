// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for communications_compose.
export interface ComposeQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications', 'compose'] as const,
  scopedAll: (scope: ComposeQueryTenantScope = {}) =>
    [
      'manager_communications',
      'compose',
      scope.tenantId ?? 'anon-tenant',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  segment: (segment: string, scope: ComposeQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'segment', segment] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
