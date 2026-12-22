// RESPONSIBILITY: Owns the canonical TanStack Query key registry for the Manager trainer_schedule module.
/**
 * @description Provides stable, module-namespaced query-key factories scoped by tenant, branch, and user so cache entries cannot collide across sessions or filters.
 * @dependencies None; consumed by module-owned query and mutation hooks.
 * @edge-case Defaults missing branchId to 'all' and missing tenantId/userId to 'anon'.
 */
export interface ScheduleQueryTenantScope {
  readonly tenantId: string | null;
  readonly branchId?: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: ScheduleQueryTenantScope): readonly string[] {
  if (!scope) return MANAGER_TRAINER_SCHEDULE_QUERY_KEYS.all;
  return [
    ...MANAGER_TRAINER_SCHEDULE_QUERY_KEYS.all,
    scope.tenantId ?? 'anon',
    scope.branchId ?? 'all',
    scope.userId ?? 'anon',
  ] as const;
}

/**
 * @description Checks whether two schedule query scopes represent the exact same tenant, branch, and user boundary.
 */
export function isSameScheduleScope(a?: ScheduleQueryTenantScope | null, b?: ScheduleQueryTenantScope | null): boolean {
  if (!a || !b) return false;
  return (
    (a.tenantId ?? 'anon') === (b.tenantId ?? 'anon')
    && (a.branchId ?? 'all') === (b.branchId ?? 'all')
    && (a.userId ?? 'anon') === (b.userId ?? 'anon')
  );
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
