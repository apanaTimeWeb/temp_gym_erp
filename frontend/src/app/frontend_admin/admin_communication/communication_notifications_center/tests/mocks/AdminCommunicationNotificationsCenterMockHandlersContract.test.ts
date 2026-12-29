// RESPONSIBILITY: Regression tests for notifications MSW read/branch/pagination/UUID contracts and API query-param forwarding.
// DATA FLOW: Fetch/MSW -> handlers -> envelope, meta, UUID 400, immutable readAt, and read=true/false assertions.

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { adminNotificationsMockHandlers } from '@/app/frontend_admin/admin_communication/communication_notifications_center/mocks/handlers/AdminCommunicationNotificationsCenterMockHandlers';
import { resetAdminNotificationsMockState } from '@/app/frontend_admin/admin_communication/communication_notifications_center/mocks/fixtures/AdminCommunicationNotificationsCenterMockState';

const server = setupServer(...adminNotificationsMockHandlers);
const base = 'https://mock.example/api/v1/admin/notifications';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => { server.resetHandlers(); resetAdminNotificationsMockState(); });
afterAll(() => server.close());

describe('notifications MSW contract parity', () => {
  it('supports read=true/read=false filtering, pagination meta, and rejects invalid branchId UUID with 400', async () => {
    const readRes = await fetch(`${base}?read=true&page=1&limit=1`);
    expect(readRes.status).toBe(StatusCodes.OK);
    const readBody = await readRes.json() as {
      data: Array<{ read: boolean }>;
      meta: { total: number; page: number; limit: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean };
    };
    expect(readBody.data.length).toBe(1);
    expect(readBody.data[0]?.read).toBe(true);
    expect(readBody.meta).toEqual({ total: 2, page: 1, limit: 1, totalPages: 2, hasNextPage: true, hasPrevPage: false });

    const unreadRes = await fetch(`${base}?read=false`);
    const unreadBody = await unreadRes.json() as { data: Array<{ read: boolean }> };
    expect(unreadBody.data.every((item) => item.read === false)).toBe(true);

    const badBranchRes = await fetch(`${base}?branchId=g1`);
    expect(badBranchRes.status).toBe(StatusCodes.BAD_REQUEST);
    const badBranchBody = await badBranchRes.json() as { errorCode: string };
    expect(badBranchBody.errorCode).toBe('NOTIFICATIONS.ID.INVALID');
  });

  it('rejects non-UUID :id with 400 and preserves immutable first readAt timestamp on repeat PATCH', async () => {
    const badRes = await fetch(`${base}/n1/read`, { method: 'PATCH' });
    expect(badRes.status).toBe(StatusCodes.BAD_REQUEST);
    const badBody = await badRes.json() as { errorCode: string };
    expect(badBody.errorCode).toBe('NOTIFICATIONS.ID.INVALID');

    const first = await (await fetch(`${base}/da7f0dae-cb59-4f18-bf75-82ad62da87a4/read`, { method: 'PATCH' })).json() as { data: { read: boolean; readAt: string } };
    expect(first.data.read).toBe(true);
    expect(first.data.readAt).toBeTruthy();

    const second = await (await fetch(`${base}/da7f0dae-cb59-4f18-bf75-82ad62da87a4/read`, { method: 'PATCH' })).json() as { data: { readAt: string } };
    expect(second.data.readAt).toBe(first.data.readAt);
  });
});
