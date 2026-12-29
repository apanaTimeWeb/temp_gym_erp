import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { MANAGER_GRIEVANCE_RESOLUTION_API } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { MOCK_GRIEVANCE_TICKETS } from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/fixtures/ManagerGrievanceResolutionMockFixtures';
import {
  managerGrievanceMockHandlers,
  resetManagerGrievanceResolutionMockState,
} from '@/app/frontend_manager/manager_grievances/grievance_resolution/mocks/handlers/ManagerGrievanceResolutionMockHandlers';

const server = setupServer(...managerGrievanceMockHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerGrievanceResolutionMockState());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerGrievanceResolutionMockHandlers state contract', () => {
  it('defines multiple fixture records so status/search states are demonstrable', () => {
    expect(MOCK_GRIEVANCE_TICKETS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(MOCK_GRIEVANCE_TICKETS.map((ticket) => ticket.status)).size).toBeGreaterThan(1);
  });

  it('returns 400 on malformed JSON and validation failures, 201 on valid create, and 409 on terminal resolve', async () => {
    const baseUrl = new URL(MANAGER_GRIEVANCE_RESOLUTION_API.BASE, window.location.origin).toString();
    const badJson = await fetch(baseUrl, { method: 'POST', body: '{bad-json' });
    expect(badJson.status).toBe(StatusCodes.BAD_REQUEST);

    const invalidCreate = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberName: '', category: 'HYGIENE', issue: '' }),
    });
    expect(invalidCreate.status).toBe(StatusCodes.BAD_REQUEST);
    const invalidPayload = await invalidCreate.json() as { validationErrors?: unknown[] };
    expect(invalidPayload.validationErrors?.length).toBeGreaterThan(0);

    const created = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberName: 'New Member', category: 'EQUIPMENT', issue: 'Bench wobble' }),
    });
    expect(created.status).toBe(StatusCodes.CREATED);

    const resolveUrl = new URL(MANAGER_GRIEVANCE_RESOLUTION_API.RESOLVE('gt3'), window.location.origin).toString();
    const resolveClosed = await fetch(resolveUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNote: 'Already closed retry' }),
    });
    expect(resolveClosed.status).toBe(StatusCodes.CONFLICT);
  });

  it('applies query search, status, and category filters on GET', async () => {
    const queryUrl = new URL(
      `${MANAGER_GRIEVANCE_RESOLUTION_API.BASE}?status=OPEN&category=HYGIENE&search=rahul`,
      window.location.origin,
    ).toString();
    const res = await fetch(queryUrl);
    expect(res.status).toBe(StatusCodes.OK);
    const json = await res.json() as { data: Array<{ memberName: string }>; meta: { total: number } };
    expect(json.meta.total).toBe(1);
    expect(json.data[0]?.memberName).toBe('Rahul Sharma');
  });
});
