/**
 * @description Canonical TanStack Query key registry strictly scoped to analytics_reports_cancellations.
 * @invariant Query keys include tenant/actor scope and normalized URL filter params.
 */
export const SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS = {
  all: ['superadmin_analytics_reports_cancellations', 'cancellations'] as const,
  scoped: (scope: string) => [...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.all, scope] as const,
  lists: () => [...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.all, 'list'] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    [...SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.lists(), queryParams] as const,
} as const;
