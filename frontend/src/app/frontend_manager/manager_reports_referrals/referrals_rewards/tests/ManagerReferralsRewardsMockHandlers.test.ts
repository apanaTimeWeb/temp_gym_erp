import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import { MANAGER_REFERRALS_REWARDS_API } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/config/manager_referrals_rewards.url_config';
import { resetManagerReferralsRewardsMockState } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/mocks/handlers/ManagerReferralsRewardsMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerReferralsRewardsMockState();
});
afterAll(() => managerMswServer.close());

describe('ManagerReferralsRewards MSW handlers parity', () => {
  it('returns canonical zero-page meta when search matches no referrals and computes live conversionRate', async () => {
    const emptyUrl = new URL(`${MANAGER_REFERRALS_REWARDS_API.BASE}?search=NO_SUCH_REFERRAL`, window.location.origin);
    const emptyRes = await fetch(emptyUrl);
    expect(emptyRes.status).toBe(200);
    const emptyJson = await emptyRes.json() as { data: unknown[]; meta: { total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean } };
    expect(emptyJson.data).toEqual([]);
    expect(emptyJson.meta).toMatchObject({ total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false });

    const kpiRes = await fetch(new URL(MANAGER_REFERRALS_REWARDS_API.KPIS, window.location.origin));
    expect(kpiRes.status).toBe(200);
    const kpiJson = await kpiRes.json() as { data: { totalReferrals: number; totalConverted: number; conversionRate: number } };
    const expectedRate = kpiJson.data.totalReferrals > 0 ? Math.round((kpiJson.data.totalConverted / kpiJson.data.totalReferrals) * 1000) / 10 : 0;
    expect(kpiJson.data.conversionRate).toBe(expectedRate);
  });

  it('returns 400 on bad JSON, 201 on create + replay with X-Cache, 409 on payload mismatch, and matches /:id/claim without %3Aid bug', async () => {
    const baseUrl = new URL(MANAGER_REFERRALS_REWARDS_API.BASE, window.location.origin).toString();
    const badRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
    expect(badRes.status).toBe(400);

    const key = 'idem-unit18-create';
    const body = JSON.stringify({ referrerName: 'Arjun', referrerId: 'M001', refereeName: 'Dev', refereePhone: '9876543210' });
    const created = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body });
    expect(created.status).toBe(201);
    const createdJson = await created.json() as { data: { id: string } };

    const replayed = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body });
    expect(replayed.status).toBe(201);
    expect(replayed.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ referrerName: 'Other', referrerId: 'M002', refereeName: 'Dev', refereePhone: '9876543210' }) });
    expect(conflict.status).toBe(409);

    const missingClaim = await fetch(new URL(MANAGER_REFERRALS_REWARDS_API.CLAIM('missing-id'), window.location.origin), {
      method: 'POST',
      headers: { 'Idempotency-Key': 'idem-unit18-missing' },
    });
    expect(missingClaim.status).toBe(404);

    const ineligibleClaim = await fetch(new URL(MANAGER_REFERRALS_REWARDS_API.CLAIM(createdJson.data.id), window.location.origin), {
      method: 'POST',
      headers: { 'Idempotency-Key': 'idem-unit18-ineligible' },
    });
    expect(ineligibleClaim.status).toBe(409);
  });
});
