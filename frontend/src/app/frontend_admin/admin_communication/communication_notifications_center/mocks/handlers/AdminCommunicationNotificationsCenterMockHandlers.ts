// RESPONSIBILITY: Owns MSW handlers for the Admin notifications feature.
// DATA FLOW: notifications API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { getAdminNotificationsMockState, setAdminNotificationsMockState } from '@/app/frontend_admin/admin_communication/communication_notifications_center/mocks/fixtures/AdminCommunicationNotificationsCenterMockState';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

const invalidIdResponse = () =>
  HttpResponse.json(
    {
      data: null,
      errorCode: 'NOTIFICATIONS.ID.INVALID',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: globalThis.crypto.randomUUID(),
      success: false,
      message: 'Notification or branch identifier must be a valid UUID.',
    },
    { status: StatusCodes.BAD_REQUEST },
  );

function parsePositiveInt(raw: string | null, fallback: number, max: number): number {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return fallback;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? Math.min(parsed, max) : fallback;
}

export const adminNotificationsMockHandlers = [
  http.get('*/api/v1/admin/notifications', ({ request }) => {
    const url = new URL(request.url);
    const readParam = url.searchParams.get('read');
    const branchId = url.searchParams.get('branchId');
    if (branchId && branchId.toUpperCase() !== 'ALL' && !UUID_PATTERN.test(branchId)) return invalidIdResponse();
    const filtered = getAdminNotificationsMockState().filter((notification) => {
      const matchRead = readParam === 'false' ? !notification.read : readParam === 'true' ? notification.read : true;
      const matchBranch = !branchId || branchId.toUpperCase() === 'ALL' || notification.branchId === branchId;
      return matchRead && matchBranch;
    });
    const page = parsePositiveInt(url.searchParams.get('page'), 1, 10_000);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 50, 100);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: filtered.slice(start, start + limit),
      meta: { total, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
  http.patch('*/api/v1/admin/notifications/:id/read', ({ params }) => {
    const id = String(params.id);
    if (!UUID_PATTERN.test(id)) return invalidIdResponse();
    const notification = getAdminNotificationsMockState().find((item) => item.id === id);
    if (!notification) return HttpResponse.json({ data: null, errorCode: 'NOTIFICATIONS.RECORD.NOT_FOUND', statusCode: StatusCodes.NOT_FOUND, requestId: globalThis.crypto.randomUUID(), success: false, message: 'Notification not found' }, { status: StatusCodes.NOT_FOUND });
    const updated = { ...notification, read: true, readAt: notification.readAt ?? new Date().toISOString() };
    setAdminNotificationsMockState(getAdminNotificationsMockState().map((item) => item.id === updated.id ? updated : item));
    return ok(updated, 'Notification marked as read');
  }),
  http.patch('*/api/v1/admin/notifications/read-all', () => {
    const now = new Date().toISOString();
    setAdminNotificationsMockState(getAdminNotificationsMockState().map((notification) => ({ ...notification, read: true, readAt: notification.readAt ?? now })));
    return ok(null, 'Notifications marked as read');
  })
];
