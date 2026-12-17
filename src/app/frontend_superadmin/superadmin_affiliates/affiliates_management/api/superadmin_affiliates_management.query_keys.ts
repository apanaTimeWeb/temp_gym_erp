/**
 * @description Canonical TanStack Query key registry for the Superadmin Affiliates Management sub-module.
 * @invariant Query identity must preserve tenant/actor scope and all request-shaping parameters.
 */
export const SUPERADMIN_AFFILIATES_QUERY_KEYS = {
  all: ['superadmin_affiliates', 'affiliates'] as const,
  scoped: (scope: string) => [...SUPERADMIN_AFFILIATES_QUERY_KEYS.all, scope] as const,
  lists: () => [...SUPERADMIN_AFFILIATES_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_AFFILIATES_QUERY_KEYS.lists(), queryParams] as const,
} as const;
