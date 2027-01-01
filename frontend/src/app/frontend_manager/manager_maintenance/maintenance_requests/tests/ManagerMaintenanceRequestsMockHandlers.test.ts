import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { MANAGER_MAINTENANCE_REQUESTS_API } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';
import { MOCK_MAINTENANCE_TICKETS } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/fixtures/ManagerMaintenanceRequestsMockFixtures';
import {
  managerMaintenanceMockHandlers,
  resetManagerMaintenanceRequestsMockState,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/mocks/handlers/ManagerMaintenanceRequestsMockHandlers';

const server = setupServer(...managerMaintenanceMockHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerMaintenanceRequestsMockState());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerMaintenanceRequestsMockHandlers state contract', () => {
  it('defines multiple fixture records with status and priority variation', () => {
    expect(MOCK_MAINTENANCE_TICKETS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(MOCK_MAINTENANCE_TICKETS.map((ticket) => ticket.priority)).size).toBeGreaterThan(1);
    expect(new Set(MOCK_MAINTENANCE_TICKETS.map((ticket) => ticket.status)).size).toBeGreaterThan(1);
  });

  it('returns 400 on bad JSON/validation, 201 on valid create, and 409 on duplicate resolve', async () => {
    const baseUrl = new URL(MANAGER_MAINTENANCE_REQUESTS_API.BASE, window.location.origin).toString();
    expect((await fetch(baseUrl, { method: 'POST', body: '{bad-json' })).status).toBe(StatusCodes.BAD_REQUEST);
    expect((await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '', equipment: '', priority: 'INVALID' }),
    })).status).toBe(StatusCodes.BAD_REQUEST);

    const created = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Cable frayed', equipment: 'Cable Machine', priority: 'CRITICAL', estimatedCost: 250000 }),
    });
    expect(created.status).toBe(StatusCodes.CREATED);
    const createdJson = await created.json() as { data: { id: string } };

    const resolveUrl = new URL(MANAGER_MAINTENANCE_REQUESTS_API.RESOLVE(createdJson.data.id), window.location.origin).toString();
    expect((await fetch(resolveUrl, { method: 'POST' })).status).toBe(StatusCodes.OK);
    expect((await fetch(resolveUrl, { method: 'POST' })).status).toBe(StatusCodes.CONFLICT);
  });

  it('filters GET requests by search, priority, and status', async () => {
    const filteredUrl = new URL(`${MANAGER_MAINTENANCE_REQUESTS_API.BASE}?priority=HIGH&status=OPEN&search=treadmill`, window.location.origin).toString();
    const res = await fetch(filteredUrl);
    expect(res.status).toBe(StatusCodes.OK);
    const json = await res.json() as { data: Array<{ equipment: string }>; meta: { total: number } };
    expect(json.meta.total).toBe(1);
    expect(json.data[0]?.equipment.toLowerCase()).toContain('treadmill');
  });
});
