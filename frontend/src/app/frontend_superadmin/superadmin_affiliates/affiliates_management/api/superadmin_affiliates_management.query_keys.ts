/**
 * @description Canonical TanStack Query key registry for the Superadmin Affiliates Management sub-module.
 * @invariant Query identity must preserve tenant/actor scope and all request-shaping parameters.
 */
export interface SuperadminAffiliatesScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminAffiliatesScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_AFFILIATES_QUERY_KEYS = {
  all: ['superadmin_affiliates', 'affiliates'] as const,
  scoped: (scope?: SuperadminAffiliatesScope) =>
    [...SUPERADMIN_AFFILIATES_QUERY_KEYS.all, resolveScopeKey(scope)] as const,
  lists: () => [...SUPERADMIN_AFFILIATES_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_AFFILIATES_QUERY_KEYS.lists(), queryParams] as const,
  scopedList: (
    scope: SuperadminAffiliatesScope | undefined,
    queryParams: Readonly<Record<string, string>>,
  ) => [...SUPERADMIN_AFFILIATES_QUERY_KEYS.scoped(scope), 'list', queryParams] as const,
} as const;
