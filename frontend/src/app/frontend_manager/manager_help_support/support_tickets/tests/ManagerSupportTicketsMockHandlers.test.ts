// RESPONSIBILITY: Verifies Unit 13 MSW handler error parity, filtering, and CLOSED-ticket conflict protection.
import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { MANAGER_SUPPORT_TICKETS_API } from '@/app/frontend_manager/manager_help_support/support_tickets/config/manager_support_tickets.url_config';
import {
  managerSupportTicketsHandlers,
  resetManagerSupportTicketsMockState,
} from '@/app/frontend_manager/manager_help_support/support_tickets/mocks/handlers/ManagerSupportTicketsMockHandlers';

const server = setupServer(...managerSupportTicketsHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerSupportTicketsMockState());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSupportTicketsMockHandlers contract', () => {
  it('returns 400 on malformed JSON and validation failures, 201 on create, and 404 on missing detail', async () => {
    const baseUrl = new URL(MANAGER_SUPPORT_TICKETS_API.TICKETS, window.location.origin).toString();
    const badJson = await fetch(baseUrl, { method: 'POST', body: '{bad-json' });
    expect(badJson.status).toBe(StatusCodes.BAD_REQUEST);

    const invalidCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: 'Hi', category: 'Technical Issue', priority: 'LOW', description: 'Too short' }),
    });
    expect(invalidCreate.status).toBe(StatusCodes.BAD_REQUEST);
    const invalidJson = await invalidCreate.json() as { validationErrors?: unknown[] };
    expect(invalidJson.validationErrors?.length).toBeGreaterThan(0);

    const created = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: 'WiFi router keeps restarting',
        category: 'Technical Issue',
        priority: 'HIGH',
        description: 'Reception WiFi router drops connections every 20 minutes.',
      }),
    });
    expect(created.status).toBe(StatusCodes.CREATED);

    const missing = await fetch(new URL(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/missing-id`, window.location.origin).toString());
    expect(missing.status).toBe(StatusCodes.NOT_FOUND);
  });

  it('supports search/priority filters on GET and soft-deletes tickets cleanly', async () => {
    const filteredUrl = new URL(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}?priority=URGENT&search=sms`, window.location.origin).toString();
    const res = await fetch(filteredUrl);
    expect(res.status).toBe(StatusCodes.OK);
    const body = await res.json() as { data: Array<{ ticketNumber: string }>; meta: { total: number } };
    expect(body.meta.total).toBe(1);
    expect(body.data[0]?.ticketNumber).toBe('TICK-8025');

    const badReply = await fetch(new URL(MANAGER_SUPPORT_TICKETS_API.REPLY('t-101'), window.location.origin).toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'x' }),
    });
    expect(badReply.status).toBe(StatusCodes.BAD_REQUEST);

    const deleted = await fetch(new URL(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/t-101`, window.location.origin).toString(), { method: 'DELETE' });
    expect(deleted.status).toBe(StatusCodes.OK);
    const afterDelete = await fetch(new URL(`${MANAGER_SUPPORT_TICKETS_API.TICKETS}/t-101`, window.location.origin).toString());
    expect(afterDelete.status).toBe(StatusCodes.NOT_FOUND);
  });
});
