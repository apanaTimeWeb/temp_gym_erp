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
  http.get(SUPERADMIN_COMMUNICATION_NOTIFICATIONS_API.NOTIFICATIONS, async () => {
    await delay(150);
    return HttpResponse.json<ApiResponse<SuperadminNotification[]>>({
      success: true,
      message: 'Notifications loaded.',
      data: [...notifications],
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
