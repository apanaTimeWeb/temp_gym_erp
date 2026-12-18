// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager schedule module.
/**
 * @description Provides stable, module-namespaced query-key factories so cache entries cannot collide across resources or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Resource-specific factories include resource identifiers whenever the query represents a specific entity.
 */
export interface ScheduleQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ScheduleQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_TRAINER_SCHEDULE_QUERY_KEYS.all;
  return [...MANAGER_TRAINER_SCHEDULE_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const MANAGER_TRAINER_SCHEDULE_QUERY_KEYS = {
  all: ['manager_schedule'] as const,
  scopedAll: (scope?: ScheduleQueryTenantScope) => scopedPrefix(scope),
  list: (filters: Record<string, string>, scope?: ScheduleQueryTenantScope) => [...scopedPrefix(scope), 'list', filters] as const,
  detail: (id: string, scope?: ScheduleQueryTenantScope) => [...scopedPrefix(scope), 'detail', id] as const,
  stats: (scope?: ScheduleQueryTenantScope) => [...scopedPrefix(scope), 'stats'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerTrainerScheduleQueryKeys = MANAGER_TRAINER_SCHEDULE_QUERY_KEYS;
