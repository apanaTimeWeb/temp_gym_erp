// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Notifications server state.
import type {
  TrainerNotificationsListQueryFilters,
  TrainerNotificationsQueryTenantScope,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const DEFAULT_TENANT_SCOPE = 'no-tenant';
const DEFAULT_BRANCH_SCOPE = 'all';
const DEFAULT_USER_SCOPE = 'anon';

function scopedPrefix(scope?: TrainerNotificationsQueryTenantScope): readonly string[] {
  const tenantId = scope?.tenantId?.trim() || DEFAULT_TENANT_SCOPE;
  const branchId = scope?.branchId?.trim() || DEFAULT_BRANCH_SCOPE;
  const userId = scope?.userId?.trim() || DEFAULT_USER_SCOPE;
  return [...TRAINER_NOTIFICATIONS_QUERY_KEYS.all, tenantId, branchId, userId] as const;
}

export const TRAINER_NOTIFICATIONS_QUERY_KEYS = {
  all: ['trainer_notifications'] as const,
  lists: (scope?: TrainerNotificationsQueryTenantScope) => [...scopedPrefix(scope), 'list'] as const,
  filteredList: (
    scope?: TrainerNotificationsQueryTenantScope,
    filters?: TrainerNotificationsListQueryFilters,
  ) =>
    [
      ...TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope),
      {
        filter: filters?.filter ?? 'all',
        type: filters?.type ?? 'ALL',
        search: (filters?.search ?? '').trim(),
      },
    ] as const,
  list: (
    page: number,
    limit: number,
    scope?: TrainerNotificationsQueryTenantScope,
    filters?: TrainerNotificationsListQueryFilters,
  ) =>
    [
      ...TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope),
      {
        page,
        limit,
        filter: filters?.filter ?? 'all',
        type: filters?.type ?? 'ALL',
        search: (filters?.search ?? '').trim(),
      },
    ] as const,
} as const;
