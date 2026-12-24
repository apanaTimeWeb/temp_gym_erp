// RESPONSIBILITY: Owns MSW handlers for the Admin notifications feature.
// DATA FLOW: notifications API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { getAdminNotificationsMockState, setAdminNotificationsMockState } from '@/app/frontend_admin/admin_communication/communication_notifications_center/mocks/fixtures/AdminCommunicationNotificationsCenterMockState';

const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

export const adminNotificationsMockHandlers = [
  http.get('*/api/v1/admin/notifications', ({ request }) => {
    const url = new URL(request.url);
    const unreadOnly = url.searchParams.get('read') === 'false';
    const data = getAdminNotificationsMockState().filter((notification) => unreadOnly ? !notification.read : true);
    return ok(data);
  }),
  http.patch('*/api/v1/admin/notifications/:id/read', ({ params }) => {
    const notification = getAdminNotificationsMockState().find((item) => item.id === String(params.id));
    if (!notification) return HttpResponse.json({ data: null, errorCode: 'ADMIN_API_NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: globalThis.crypto.randomUUID(), success: false, message: 'Notification not found' }, { status: StatusCodes.NOT_FOUND });
    const updated = { ...notification, read: true };
    setAdminNotificationsMockState(getAdminNotificationsMockState().map((item) => item.id === updated.id ? updated : item));
    return ok(updated, 'Notification marked as read');
  }),
  http.patch('*/api/v1/admin/notifications/read-all', () => {
    setAdminNotificationsMockState(getAdminNotificationsMockState().map((notification) => ({ ...notification, read: true })));
    return ok(null, 'Notifications marked as read');
  })
];
