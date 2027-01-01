// RESPONSIBILITY: MSW handlers mirroring ApiResponse<T> envelope symmetry for notifications_inbox.
// PRESERVED EXPORTS: managerNotificationsHandlers, resetManagerNotificationsInboxMockState.
import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';

import { MANAGER_NOTIFICATIONS_INBOX_API } from '@/app/frontend_manager/manager_communications/notifications_inbox/config/manager_notifications_inbox.url_config';
import { MANAGER_NOTIFICATIONS_INBOX_STATUS_VALUES } from '@/app/frontend_manager/manager_communications/notifications_inbox/constants/manager_notifications_inbox.constants';
import { MOCK_NOTIFICATIONS } from '@/app/frontend_manager/manager_communications/notifications_inbox/mocks/fixtures/ManagerNotificationsInboxMockData';

export function buildNotificationsMockApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `*${normalized}`;
}

let notifications = structuredClone(MOCK_NOTIFICATIONS);

export function resetManagerNotificationsInboxMockState(): void {
  notifications = structuredClone(MOCK_NOTIFICATIONS);
}

function checkIdempotencyKey(request: Request) {
  const key = request.headers.get('Idempotency-Key');
  if (!key || !key.trim()) {
    return HttpResponse.json(
      {
        success: false,
        requestId: crypto.randomUUID(),
        message: 'Missing Idempotency-Key header',
        data: null,
        errorCode: 'MISSING_IDEMPOTENCY_KEY',
        statusCode: StatusCodes.BAD_REQUEST,
      },
      { status: StatusCodes.BAD_REQUEST },
    );
  }
  return null;
}

export const managerNotificationsHandlers = [
  http.get(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.BASE), ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').toLowerCase();
    const type = url.searchParams.get('type') ?? 'ALL';
    const priority = url.searchParams.get('priority') ?? 'ALL';
    const status = url.searchParams.get('status') ?? 'ALL';
    const items = notifications.filter((item) =>
      (!search || item.title.toLowerCase().includes(search) || item.message.toLowerCase().includes(search) || Boolean(item.memberName?.toLowerCase().includes(search))) &&
      (type === 'ALL' || item.type === type) &&
      (priority === 'ALL' || item.priority === priority) &&
      (status === MANAGER_NOTIFICATIONS_INBOX_STATUS_VALUES.ALL || item.status === status),
    );
    return HttpResponse.json(
      { success: true, requestId: crypto.randomUUID(), message: 'Notifications fetched', data: { notifications: items, total: items.length } },
      { status: StatusCodes.OK },
    );
  }),
  http.get(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.KPIS), () => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return HttpResponse.json(
      {
        success: true,
        requestId: crypto.randomUUID(),
        message: 'Notification KPIs fetched',
        data: {
          total: notifications.length,
          unread: notifications.filter((n) => n.status === MANAGER_NOTIFICATIONS_INBOX_STATUS_VALUES.UNREAD).length,
          highPriority: notifications.filter((n) => n.priority === 'HIGH').length,
          todayCount: notifications.filter((n) => n.createdAt.slice(0, 10) === todayPrefix).length,
        },
      },
      { status: StatusCodes.OK },
    );
  }),
  http.patch(buildNotificationsMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id/read`), ({ params, request }) => {
    const missing = checkIdempotencyKey(request);
    if (missing) return missing;
    if (!notifications.some((n) => n.id === params.id)) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          message: 'Notification not found',
          data: null,
          errorCode: 'COMM.NOTIFICATIONS.NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    notifications = notifications.map((n) => n.id === params.id ? { ...n, status: MANAGER_NOTIFICATIONS_INBOX_STATUS_VALUES.READ, readAt: new Date().toISOString() } : n);
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Notification marked as read', data: null }, { status: StatusCodes.OK });
  }),
  http.patch(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.MARK_ALL_READ), ({ request }) => {
    const missing = checkIdempotencyKey(request);
    if (missing) return missing;
    notifications = notifications.map((n) => ({ ...n, status: MANAGER_NOTIFICATIONS_INBOX_STATUS_VALUES.READ, readAt: new Date().toISOString() }));
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'All notifications marked as read', data: null }, { status: StatusCodes.OK });
  }),
  http.delete(buildNotificationsMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id`), ({ params, request }) => {
    const missing = checkIdempotencyKey(request);
    if (missing) return missing;
    if (!notifications.some((n) => n.id === params.id)) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          message: 'Notification not found',
          data: null,
          errorCode: 'COMM.NOTIFICATIONS.NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    notifications = notifications.filter((n) => n.id !== params.id);
    return HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Notification dismissed', data: null }, { status: StatusCodes.OK });
  }),
];
