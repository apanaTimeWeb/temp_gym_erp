/**
 * @description Canonical TanStack Query key factory for Superadmin Affiliates Payout History.
 * @invariant Query keys include active tenant/actor scope and normalized URL filter params.
 */
export interface SuperadminAffiliatesPayoutHistoryScope {
  tenantId?: string | null;
  userId?: string | null;
}

const resolveScopeKey = (scope?: SuperadminAffiliatesPayoutHistoryScope) => ({
  tenantId: scope?.tenantId ?? 'global',
  userId: scope?.userId ?? 'anonymous',
});

export const SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS = {
  all: ['superadmin_affiliates_payout_history', 'payout_history'] as const,
  scoped: (scope?: SuperadminAffiliatesPayoutHistoryScope) =>
    [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.all, resolveScopeKey(scope)] as const,
  lists: () => [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.lists(), queryParams] as const,
  scopedList: (
    scope: SuperadminAffiliatesPayoutHistoryScope | undefined,
    queryParams: Readonly<Record<string, string>>,
  ) => [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.scoped(scope), 'list', queryParams] as const,
} as const;
