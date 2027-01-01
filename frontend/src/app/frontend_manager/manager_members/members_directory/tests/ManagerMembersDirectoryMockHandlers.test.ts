import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';

import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import { resetManagerMembersDirectoryMockState } from '@/app/frontend_manager/manager_members/members_directory/mocks/handlers/ManagerMembersDirectoryMockState';
import {
  buildCreateMemberApiPayload,
  buildUpdateMemberApiPayload,
  normalizeMemberBillingCycleForApi,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryBuildMemberPayload';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerMembersDirectoryMockState();
});
afterAll(() => managerMswServer.close());

describe('ManagerMembersDirectory MSW handlers & DTO payload normalization', () => {
  it('returns canonical PaginationMeta and supports planId/sortBy/sortOrder params', async () => {
    const url = new URL(`${MANAGER_MEMBERS_DIRECTORY_API.BASE}?sortBy=name&sortOrder=desc&page=1&limit=2`, window.location.origin);
    const res = await fetch(url);
    expect(res.status).toBe(200);
    const json = await res.json() as { data: { members: unknown[]; total: number }; meta: { total: number; page: number; limit: number; totalPages: number } };
    expect(json.data.members.length).toBeLessThanOrEqual(2);
    expect(json.meta.total).toBe(json.data.total);
    expect(json.meta.page).toBe(1);
    expect(json.meta.limit).toBe(2);
    expect(json.meta.totalPages).toBe(Math.ceil(json.data.total / 2));
  });

  it('returns 400 on malformed JSON, 201 on create + replay with X-Cache, 409 on payload mismatch, and 404 on deleting missing member', async () => {
    const baseUrl = new URL(MANAGER_MEMBERS_DIRECTORY_API.BASE, window.location.origin).toString();
    const badRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{invalid' });
    expect(badRes.status).toBe(400);

    const key = 'idem-unit16-test';
    const body = JSON.stringify({ name: 'Asha Rao', phone: '9876543210' });
    const createRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body });
    expect(createRes.status).toBe(201);

    const replayRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body });
    expect(replayRes.status).toBe(201);
    expect(replayRes.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflictRes = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ name: 'Other', phone: '9876543210' }) });
    expect(conflictRes.status).toBe(409);

    const deleteMissing = await fetch(new URL(MANAGER_MEMBERS_DIRECTORY_API.GET_ONE('missing-id'), window.location.origin), { method: 'DELETE' });
    expect(deleteMissing.status).toBe(404);
  });

  it('normalizes FE billing cycles and strips non-whitelisted fields from create/update payloads', () => {
    expect(normalizeMemberBillingCycleForApi('ONE_MONTH')).toBe('MONTHLY');
    expect(normalizeMemberBillingCycleForApi('THREE_MONTHS')).toBe('QUARTERLY');
    expect(normalizeMemberBillingCycleForApi('SIX_MONTHS')).toBe('HALF_YEARLY');
    expect(normalizeMemberBillingCycleForApi('TWELVE_MONTHS')).toBe('YEARLY');
    expect(normalizeMemberBillingCycleForApi('Semiannual')).toBe('HALF_YEARLY');
    expect(normalizeMemberBillingCycleForApi('Annual')).toBe('YEARLY');

    const createPayload = buildCreateMemberApiPayload({
      name: 'Kiran',
      phone: '9876543210',
      gender: 'MALE',
      billingCycle: 'THREE_MONTHS',
      planId: 'plan-1',
      totalAmount: 5000,
      paidAmount: 2000,
      pendingAmount: 3000,
      advanceAmount: 0,
      expiryDate: '2027-03-01',
    }, 200000, 'ACTIVE');
    expect(createPayload.billingCycle).toBe('QUARTERLY');
    expect(createPayload.paidAmount).toBe(200000);
    expect(createPayload).not.toHaveProperty('totalAmount');
    expect(createPayload).not.toHaveProperty('pendingAmount');
    expect(createPayload).not.toHaveProperty('advanceAmount');
    expect(createPayload).not.toHaveProperty('expiryDate');

    const updatePayload = buildUpdateMemberApiPayload({
      name: 'Kiran',
      phone: '9876543210',
      gender: 'MALE',
      billingCycle: 'ONE_MONTH',
      planId: 'plan-1',
      totalAmount: 5000,
      paidAmount: 2000,
      pendingAmount: 3000,
      advanceAmount: 0,
      expiryDate: '2027-03-01',
    });
    expect(updatePayload).toEqual({ name: 'Kiran', phone: '9876543210', gender: 'MALE' });
  });
});
