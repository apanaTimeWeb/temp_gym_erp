import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import { MANAGER_REPORTS_OVERVIEW_API } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerReportsOverview MSW handlers parity', () => {
  it('handles empty, server-error, and unauthorized summary scenarios cleanly', async () => {
    const emptyRes = await fetch(new URL(`${MANAGER_REPORTS_OVERVIEW_API.SUMMARY}?scenario=EMPTY`, window.location.origin));
    expect(emptyRes.status).toBe(200);
    const emptyJson = await emptyRes.json() as { data: { revenueData: unknown[] } };
    expect(emptyJson.data.revenueData).toEqual([]);

    const errRes = await fetch(new URL(`${MANAGER_REPORTS_OVERVIEW_API.SUMMARY}?scenario=SERVER_500`, window.location.origin));
    expect(errRes.status).toBe(500);

    const unauthRes = await fetch(new URL(`${MANAGER_REPORTS_OVERVIEW_API.SUMMARY}?scenario=UNAUTHORIZED`, window.location.origin));
    expect(unauthRes.status).toBe(401);
  });

  it('rejects missing Idempotency-Key and malformed JSON on export with 400 and queues valid export with 202', async () => {
    const exportUrl = new URL(MANAGER_REPORTS_OVERVIEW_API.EXPORT, window.location.origin).toString();
    const noKey = await fetch(exportUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    expect(noKey.status).toBe(400);

    const badJson = await fetch(exportUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-u19-bad' }, body: '{bad' });
    expect(badJson.status).toBe(400);

    const ok = await fetch(exportUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-u19-ok' },
      body: JSON.stringify({ dataType: 'Members', format: 'CSV', targetGym: 'Main', fromDate: '2026-12-01', toDate: '2026-12-31' }),
    });
    expect(ok.status).toBe(202);
  });
});
