import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import { MANAGER_MEMBERSHIP_LIFECYCLE_API } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/config/manager_membership_lifecycle.url_config';
import { resetManagerMembershipLifecycleMockState } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/mocks/handlers/ManagerMembershipLifecycleMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerMembershipLifecycleMockState();
});
afterAll(() => managerMswServer.close());

describe('ManagerMembershipLifecycle MSW handlers parity', () => {
  it('returns canonical PaginationMeta and filters BRONZE/SILVER/GOLD tiers cleanly', async () => {
    const url = new URL(`${MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE}?tier=BRONZE&page=1&limit=5`, window.location.origin);
    const res = await fetch(url);
    expect(res.status).toBe(200);
    const json = await res.json() as {
      data: { plans: Array<{ tier: string }>; total: number };
      meta: { total: number; page: number; limit: number; totalPages: number };
    };
    expect(json.data.plans.length).toBeGreaterThan(0);
    expect(json.data.plans.every((plan) => plan.tier === 'BRONZE')).toBe(true);
    expect(json.meta).toEqual({
      total: json.data.total,
      page: 1,
      limit: 5,
      totalPages: Math.ceil(json.data.total / 5),
      hasNextPage: json.data.total > 5,
      hasPrevPage: false,
    });
  });

  it('returns 400 on malformed JSON, 201 on create + replay with X-Cache, and 409 on payload mismatch', async () => {
    const baseUrl = new URL(MANAGER_MEMBERSHIP_LIFECYCLE_API.BASE, window.location.origin).toString();
    const badRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad-json' });
    expect(badRes.status).toBe(400);

    const key = 'idem-unit17-create';
    const payload = JSON.stringify({
      name: 'Silver Flex', tier: 'SILVER', price1Month: 200000, price3Month: 550000,
      price6Month: 1000000, price12Month: 1800000, features: ['Gym Floor'], isActive: true,
    });
    const created = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: payload });
    expect(created.status).toBe(201);

    const replayed = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: payload });
    expect(replayed.status).toBe(201);
    expect(replayed.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ name: 'Different', tier: 'GOLD' }) });
    expect(mismatch.status).toBe(409);

    const crRes = await fetch(new URL(MANAGER_MEMBERSHIP_LIFECYCLE_API.CHANGE_REQUESTS, window.location.origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-unit17-cr' },
      body: JSON.stringify({ planId: 'p1', note: 'Corporate discount request' }),
    });
    expect(crRes.status).toBe(201);
  });
});
