/**
 * @description Canonical TanStack Query key factory for Superadmin Affiliates Payout History.
 * @invariant Query keys include active tenant/actor scope and normalized URL filter params.
 */
export const SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS = {
  all: ['superadmin_affiliates_payout_history', 'payout_history'] as const,
  scoped: (scope: string) => [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.all, scope] as const,
  lists: () => [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.lists(), queryParams] as const,
} as const;
