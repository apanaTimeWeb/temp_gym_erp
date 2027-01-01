import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';
import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/config/superadmin_communication_notifications.url_config';
import { MOCK_SUPERADMIN_NOTIFICATIONS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/mocks/fixtures/SuperadminCommunicationNotificationsMockFixtures';
import type { SuperadminNotification } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/types/superadmin_communication_notifications.types';
import type { ApiResponse } from '@/lib/api';

let notifications: SuperadminNotification[] = [...MOCK_SUPERADMIN_NOTIFICATIONS];
export const resetSuperadminCommunicationNotificationsMockState = () => {
  notifications = [...MOCK_SUPERADMIN_NOTIFICATIONS];
};
export const superadminCommunicationNotificationsHandlers = [
  http.get(SUPERADMIN_COMMUNICATION_NOTIFICATIONS_API.NOTIFICATIONS, async ({ request }) => {
    await delay(150);
    const url = new URL(request.url);
    const rawPage = Number(url.searchParams.get('page') || '1');
    const rawLimit = Number(url.searchParams.get('limit') || '50');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 50;
    const typeFilter = (url.searchParams.get('type') || '').trim().toUpperCase();
    const unreadOnly = url.searchParams.get('unreadOnly');
    const filtered = notifications.filter((notification) => {
      const matchesType = !typeFilter || notification.type === typeFilter;
      const matchesUnread = unreadOnly !== 'true' && unreadOnly !== '1' ? true : !notification.read;
      return matchesType && matchesUnread;
    });
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const data = filtered.slice((page - 1) * limit, page * limit);
    return HttpResponse.json<ApiResponse<SuperadminNotification[]>>({
      success: true,
      message: 'Notifications loaded.',
      data,
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: crypto.randomUUID(),
    });
  }),
  http.patch(SUPERADMIN_COMMUNICATION_NOTIFICATIONS_API.NOTIFICATION_READ_PATTERN, async ({ params, request }) => {
    await delay(100);
    if (!request.headers.get('Idempotency-Key')) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Idempotency-Key required',
          error: 'Idempotency-Key required',
          data: null,
          errorCode: 'VALIDATION_ERROR',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST }
      );
    }
    const id = String(params.id ?? '');
    const idx = notifications.findIndex((notification) => notification.id === id);
    if (idx < 0) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Notification not found.',
          error: 'Notification not found.',
          data: null,
          errorCode: 'NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND }
      );
    }
    notifications[idx] = { ...notifications[idx]!, read: true };
    return HttpResponse.json<ApiResponse<SuperadminNotification>>({
      success: true,
      message: 'Notification marked as read.',
      data: notifications[idx]!,
      requestId: crypto.randomUUID(),
    });
  }),
  http.patch(SUPERADMIN_COMMUNICATION_NOTIFICATIONS_API.NOTIFICATIONS_READ_ALL, async ({ request }) => {
    await delay(100);
    if (!request.headers.get('Idempotency-Key')) {
      return HttpResponse.json(
        {
          success: false,
          message: 'Idempotency-Key required',
          error: 'Idempotency-Key required',
          data: null,
          errorCode: 'VALIDATION_ERROR',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST }
      );
    }
    notifications = notifications.map((notification) => ({ ...notification, read: true }));
    return HttpResponse.json<ApiResponse<SuperadminNotification[]>>({
      success: true,
      message: 'Notifications marked as read.',
      data: [...notifications],
      requestId: crypto.randomUUID(),
    });
  }),
];
