// RESPONSIBILITY: Verifies Unit 14 MSW handler error parity, pagination meta, search on interest, and duplicate convert 409 guard.
import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import {
  managerInquiriesHandlers,
  resetManagerInquiriesPipelineMockState,
} from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/mocks/handlers/ManagerInquiriesPipelineMockHandlers';

const server = setupServer(...managerInquiriesHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerInquiriesPipelineMockState());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerInquiriesPipelineMockHandlers contract', () => {
  it('returns 400 on bad JSON/validation, 201 on create, 404 on missing detail, and 409 on duplicate convert', async () => {
    const baseUrl = new URL(MANAGER_INQUIRIES_PIPELINE_API.BASE, window.location.origin).toString();
    expect((await fetch(baseUrl, { method: 'POST', body: '{bad-json' })).status).toBe(StatusCodes.BAD_REQUEST);
    expect((await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', phone: '', interest: '' }),
    })).status).toBe(StatusCodes.BAD_REQUEST);

    const created = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Lead', phone: '9876543210', interest: 'CrossFit' }),
    });
    expect(created.status).toBe(StatusCodes.CREATED);

    const missing = await fetch(new URL(MANAGER_INQUIRIES_PIPELINE_API.GET_ONE('missing-id'), window.location.origin).toString());
    expect(missing.status).toBe(StatusCodes.NOT_FOUND);

    const convertUrl = new URL(MANAGER_INQUIRIES_PIPELINE_API.CONVERT('inq-001'), window.location.origin).toString();
    expect((await fetch(convertUrl, { method: 'POST', body: '{}' })).status).toBe(StatusCodes.CREATED);
    expect((await fetch(convertUrl, { method: 'POST', body: '{}' })).status).toBe(StatusCodes.CONFLICT);
  });

  it('searches interest, paginates safely with meta, and computes live stats', async () => {
    const searchUrl = new URL(`${MANAGER_INQUIRIES_PIPELINE_API.BASE}?search=crossfit&page=0&limit=5`, window.location.origin).toString();
    const res = await fetch(searchUrl);
    expect(res.status).toBe(StatusCodes.OK);
    const json = await res.json() as { data: { inquiries: Array<{ name: string }> }; meta: { page: number; total: number } };
    expect(json.meta.page).toBe(1);
    expect(json.meta.total).toBeGreaterThanOrEqual(1);
    expect(json.data.inquiries[0]?.name).toBe('Vikram Singh');

    const statsRes = await fetch(new URL(MANAGER_INQUIRIES_PIPELINE_API.STATS, window.location.origin).toString());
    const statsJson = await statsRes.json() as { data: { total: number; new: number; followUp: number; converted: number; lost: number } };
    expect(statsJson.data.total).toBe(
      statsJson.data.new + statsJson.data.followUp + statsJson.data.converted + statsJson.data.lost,
    );
  });
});
