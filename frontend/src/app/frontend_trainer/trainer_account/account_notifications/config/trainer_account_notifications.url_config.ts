// RESPONSIBILITY: Canonical navigation and API endpoint contract owned strictly 1:1 by trainer_account/account_notifications.
// DATA FLOW: Feature navigation/API consumers -> named URL constants -> TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES / TRAINER_ACCOUNT_NOTIFICATIONS_API.
import type { TrainerNotificationsListQueryFilters } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const TRAINER_ACCOUNT_NOTIFICATIONS_PAGE_DASHBOARD = '/frontend_trainer/trainer_dashboard/dashboard_overview';
const TRAINER_ACCOUNT_NOTIFICATIONS_PAGE_LIST = '/frontend_trainer/trainer_account/account_notifications';

const TRAINER_ACCOUNT_NOTIFICATIONS_API_LIST = '/api/v1/trainer/notifications';
const TRAINER_ACCOUNT_NOTIFICATIONS_API_LIST_PAGINATED = (
  page: number,
  limit: number,
  filters?: TrainerNotificationsListQueryFilters,
): string => {
  const params = new URLSearchParams({
    page: String(Math.max(1, Math.trunc(page))),
    limit: String(Math.max(1, Math.trunc(limit))),
  });
  if (filters?.filter === 'unread') params.set('filter', 'unread');
  if (filters?.type && filters.type !== 'ALL') params.set('type', filters.type);
  const trimmedSearch = filters?.search?.trim();
  if (trimmedSearch) params.set('search', trimmedSearch);
  return `${TRAINER_ACCOUNT_NOTIFICATIONS_API_LIST}?${params.toString()}`;
};
const TRAINER_ACCOUNT_NOTIFICATIONS_API_MARK_READ = (id: string) =>
  `/api/v1/trainer/trainer_notifications/${encodeURIComponent(id)}/read` as const;
const TRAINER_ACCOUNT_NOTIFICATIONS_API_MARK_ALL_READ = '/api/v1/trainer/trainer_notifications/read-all';
const TRAINER_ACCOUNT_NOTIFICATIONS_API_WS_ENDPOINT = '/trainer/trainer_notifications/ws';

export const TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES = {
  DASHBOARD: TRAINER_ACCOUNT_NOTIFICATIONS_PAGE_DASHBOARD,
  LIST: TRAINER_ACCOUNT_NOTIFICATIONS_PAGE_LIST,
} as const;

export const TRAINER_ACCOUNT_NOTIFICATIONS_API = {
  LIST: TRAINER_ACCOUNT_NOTIFICATIONS_API_LIST,
  LIST_PAGINATED: TRAINER_ACCOUNT_NOTIFICATIONS_API_LIST_PAGINATED,
  MARK_READ: TRAINER_ACCOUNT_NOTIFICATIONS_API_MARK_READ,
  MARK_ALL_READ: TRAINER_ACCOUNT_NOTIFICATIONS_API_MARK_ALL_READ,
  WS_ENDPOINT: TRAINER_ACCOUNT_NOTIFICATIONS_API_WS_ENDPOINT,
} as const;
