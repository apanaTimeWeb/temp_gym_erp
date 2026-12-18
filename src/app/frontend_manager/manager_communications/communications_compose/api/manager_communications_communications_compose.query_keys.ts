// RESPONSIBILITY: Owns the canonical tenant-scoped TanStack Query key registry for communications_compose.
/**
 * @description Provides stable, tenant- and user-scoped query-key factories so compose recipient caches cannot collide across tenants or accounts.
 * @dependencies Consumed by communications_compose query and mutation hooks.
 * @edge-case Empty/null scope fields normalize safely to null inside cache keys.
 */
export interface ComposeQueryTenantScope {
  tenantId?: string | null;
  userId?: string | null;
}

export const MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS = {
  all: ['manager_communications', 'compose'] as const,
  scopedAll: (scope: ComposeQueryTenantScope = {}) =>
    ['manager_communications', 'compose', scope.tenantId ?? null, scope.userId ?? null] as const,
  segment: (segment: string, scope: ComposeQueryTenantScope = {}) =>
    [...MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS.scopedAll(scope), 'segment', segment] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerCommunicationsCampaignsQueryKeys = MANAGER_COMMUNICATIONS_CAMPAIGNS_QUERY_KEYS;
