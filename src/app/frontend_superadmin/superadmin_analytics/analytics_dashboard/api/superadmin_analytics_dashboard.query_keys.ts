/**
 * @description Canonical TanStack Query key registry strictly scoped to analytics_dashboard.
 * @invariant Query identity preserves tenant/actor scope and every request-shaping date parameter.
 */
export const SUPERADMIN_ANALYTICS_QUERY_KEYS = {
  all: ['superadmin_analytics', 'analytics'] as const,
  scoped: (scope: string) => [...SUPERADMIN_ANALYTICS_QUERY_KEYS.all, scope] as const,
  byRange: (timeRange: string, customStart: string, customEnd: string) =>
    ['superadmin_analytics', 'analytics', timeRange, customStart, customEnd] as const,
} as const;
