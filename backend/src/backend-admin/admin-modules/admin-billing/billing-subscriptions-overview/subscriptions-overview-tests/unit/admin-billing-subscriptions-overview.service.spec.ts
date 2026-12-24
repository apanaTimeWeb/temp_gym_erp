// RESPONSIBILITY: Unit specs verifying minor-unit savings math, renewal days, subscription/KPIs caching & RAG, toggleAutoRenew idempotency, and errors.
// FLOW: Jest -> domain helpers & createSubOverviewHarness() -> zero network/DB.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { SUB_OVERVIEW_EVENTS } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-constants/admin-billing-subscriptions-overview.constants';
import {
  computeAnnualSavingsMinor,
  computeDaysUntilRenewal,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-domain/admin-billing-subscriptions-overview.domain';
import {
  SubOverviewMutationFailedException,
  SubOverviewNotFoundException,
  SubOverviewQueryFailedException,
  SubOverviewUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-exceptions/admin-billing-subscriptions-overview.exceptions';
import { createSubOverviewHarness } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-tests/harness/billing-subscriptions-overview.harness';

import type { ActiveSubscriptionRawRow } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const SUB_A = '66666666-6666-4666-8666-666666666661';
const PLAN_A = '77777777-7777-4777-8777-777777777771';
const REQ_ID = '88888888-8888-4888-8888-888888888881';
const IDEMP_KEY = '55555555-5555-4555-8555-555555555555';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

const SAMPLE_SUB: ActiveSubscriptionRawRow = {
  id: SUB_A, plan_id: PLAN_A, plan_code: 'GROWTH', plan_name: 'Growth Plan',
  status: 'ACTIVE', auto_renew: true,
  starts_at: '2026-12-01T00:00:00.000Z',
  expires_at: new Date(Date.now() + 10 * 86_400_000).toISOString(),
  currency: 'INR', billing_cycle: 'MONTHLY',
  price_minor: '499900', price_annual_minor: '4999000',
  member_limit: 500, max_staff: 25, db_limit_gb: '20', binary_limit_gb: '30',
};

function mockResponse(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('admin-billing/billing-subscriptions-overview Service & Domain', () => {
  it('computes BIGINT annual savings and non-negative renewal days', () => {
    expect(computeAnnualSavingsMinor(499900n, 4999000n)).toBe(999800n);
    expect(computeAnnualSavingsMinor(499900n, 0n)).toBe(0n);
    const now = new Date('2026-12-24T00:00:00.000Z');
    expect(computeDaysUntilRenewal('2026-12-20T00:00:00.000Z', now)).toBe(0);
    expect(computeDaysUntilRenewal('2026-12-31T00:00:00.000Z', now)).toBe(7);
  });

  it('serves cached subscription & KPIs in JSON and RAG Markdown', async () => {
    const harness = createSubOverviewHarness(GYM_A, REQ_ID);
    harness.readRepo.findActiveSubscription.mockResolvedValueOnce(SAMPLE_SUB);
    harness.readRepo.countActiveTenantBranches.mockResolvedValueOnce(3);

    const r1 = mockResponse();
    const sub = await harness.queryController.fetchSubscription(ACTOR, {}, r1.res);
    if (typeof sub !== 'string') {
      expect(sub.data).toMatchObject({
        planName: 'Growth Plan',
        tier: 'GROWTH',
        gymCount: 3,
        storageGb: 50,
        monthlyPriceMinor: '499900',
      });
    }

    const r2 = mockResponse();
    const rag = await harness.queryController.fetchSubscription(ACTOR, { format: 'rag' }, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('Growth Plan');
    expect(harness.readRepo.findActiveSubscription).toHaveBeenCalledTimes(1);

    harness.readRepo.findActiveSubscription.mockResolvedValueOnce(SAMPLE_SUB);
    harness.readRepo.countInvoices.mockResolvedValueOnce(8);
    const kpiRes = mockResponse();
    const kpis = await harness.queryController.fetchKPIs(ACTOR, {}, kpiRes.res);
    if (typeof kpis !== 'string') {
      expect(kpis.data).toMatchObject({
        currentPlan: 'Growth Plan',
        totalInvoices: 8,
        savedWithAnnualMinor: '999800',
        monthlySpendMinor: '499900',
      });
    }
  });

  it('toggles autoRenew atomically with outbox event, cache bump, and idempotent replay', async () => {
    const harness = createSubOverviewHarness(GYM_A, REQ_ID);
    const r1 = mockResponse();
    const first = await harness.commandController.toggleAutoRenew(ACTOR, IDEMP_KEY, undefined, r1.res);
    expect(r1.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(first.data).toBeNull();
    expect(harness.writeRepo.setAutoRenew).toHaveBeenCalledWith(expect.anything(), GYM_A, SUB_A, false);
    expect(harness.eventsAndAudits[0]?.eventName).toBe(SUB_OVERVIEW_EVENTS.AUTO_RENEW_TOGGLED);
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);

    const r2 = mockResponse();
    await harness.commandController.toggleAutoRenew(ACTOR, IDEMP_KEY, undefined, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect(harness.writeRepo.setAutoRenew).toHaveBeenCalledTimes(1);
  });

  it('enforces 401, 404 when no active subscription, and safe 500s', async () => {
    const harness = createSubOverviewHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(harness.queryController.fetchSubscription(undefined, {}, res)).rejects.toThrow(SubOverviewUnauthenticatedException);
    await expect(harness.queryController.fetchKPIs(undefined, {}, res)).rejects.toThrow(SubOverviewUnauthenticatedException);
    await expect(harness.commandController.toggleAutoRenew(undefined, IDEMP_KEY, undefined, res)).rejects.toThrow(SubOverviewUnauthenticatedException);

    harness.readRepo.findActiveSubscription.mockResolvedValueOnce(null);
    await expect(harness.queryService.getCurrentSubscription({})).rejects.toThrow(SubOverviewNotFoundException);

    harness.writeRepo.lockActiveSubscription.mockResolvedValueOnce(null);
    await expect(harness.orchestrator.toggleAutoRenew(ACTOR, undefined)).rejects.toThrow(SubOverviewNotFoundException);

    harness.readRepo.findActiveSubscription.mockRejectedValueOnce(new Error('secret db failure'));
    await expect(harness.queryService.getKpis({})).rejects.toThrow(SubOverviewQueryFailedException);

    harness.writeRepo.setAutoRenew.mockRejectedValueOnce(new Error('secret write error'));
    await expect(harness.orchestrator.toggleAutoRenew(ACTOR, undefined)).rejects.toThrow(SubOverviewMutationFailedException);
  });
});
