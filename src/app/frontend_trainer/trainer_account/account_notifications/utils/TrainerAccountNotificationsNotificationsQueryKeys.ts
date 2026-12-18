// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Notifications server state.

export interface TrainerNotificationsQueryTenantScope {
  readonly tenantId: string | null;
  readonly userId: string | null;
}

function scopedPrefix(scope?: TrainerNotificationsQueryTenantScope): readonly string[] {
  if (!scope || (!scope.tenantId && !scope.userId)) return TRAINER_NOTIFICATIONS_QUERY_KEYS.all;
  return [...TRAINER_NOTIFICATIONS_QUERY_KEYS.all, scope.tenantId ?? 'anon', scope.userId ?? 'anon'] as const;
}

export const TRAINER_NOTIFICATIONS_QUERY_KEYS = {
  all: ['trainer_notifications'] as const,
  lists: (scope?: TrainerNotificationsQueryTenantScope) => [...scopedPrefix(scope), 'list'] as const,
  list: (page: number, limit: number, scope?: TrainerNotificationsQueryTenantScope) =>
    [...TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope), { page, limit }] as const,
} as const;
