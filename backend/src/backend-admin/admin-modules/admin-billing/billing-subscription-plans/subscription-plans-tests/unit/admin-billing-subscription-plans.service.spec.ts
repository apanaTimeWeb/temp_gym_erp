// RESPONSIBILITY: Unit specs verifying tier derivation, minor units, fetchPlans caching/RAG, upgradePlan idempotency/conflicts, and errors.
// FLOW: Jest -> domain helpers & createSubPlansHarness() -> zero network/DB.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import { SUB_PLANS_EVENTS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';
import {
  assertPlanUuid,
  computeStorageGb,
  derivePlanTier,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-domain/admin-billing-subscription-plans.domain';
import {
  SubPlansAlreadyCurrentException,
  SubPlansInvalidIdException,
  SubPlansMutationFailedException,
  SubPlansNotFoundException,
  SubPlansQueryFailedException,
  SubPlansUnauthenticatedException,
  SubPlansUpgradePendingException,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';
import { createSubPlansHarness } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-tests/harness/billing-subscription-plans.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PLAN_CURR = '77777777-7777-4777-8777-777777777771';
const PLAN_PRO = '77777777-7777-4777-8777-777777777772';
const REQ_ID = '88888888-8888-4888-8888-888888888881';
const IDEMP_KEY = '55555555-5555-4555-8555-555555555555';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function mockResponse(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('admin-billing/billing-subscription-plans Service & Domain', () => {
  it('derives canonical plan tiers, validates UUIDs, and computes storage GB', () => {
    expect(derivePlanTier('GROWTH_MONTHLY')).toBe('GROWTH');
    expect(derivePlanTier('PRO_ANNUAL')).toBe('PRO');
    expect(derivePlanTier('ENTERPRISE')).toBe('ENTERPRISE');
    expect(derivePlanTier('SA-DASH-ENT')).toBe('ENTERPRISE');
    expect(derivePlanTier('MANAGEMENT_BASIC')).toBe('STARTER');
    expect(derivePlanTier('BASIC')).toBe('STARTER');
    expect(assertPlanUuid(PLAN_PRO)).toBe(PLAN_PRO);
    expect(() => assertPlanUuid('plan_pro')).toThrow(SubPlansInvalidIdException);
    expect(computeStorageGb('20', '30')).toBe(50);
  });

  it('lists active public plans with isCurrent, minor units, caching, and ?format=rag', async () => {
    const harness = createSubPlansHarness(GYM_A, REQ_ID);
    harness.readRepo.listPublicActivePlans.mockResolvedValueOnce([{
      id: PLAN_CURR, code: 'GROWTH', name: 'Growth', description: null,
      price_minor: '499900', price_annual_minor: '4999000', setup_fee_minor: '0',
      currency: 'INR', billing_cycle: 'MONTHLY', branch_limit: 5, member_limit: 500,
      max_staff: 25, db_limit_gb: '20', binary_limit_gb: '30', features_json: ['Reports'],
    }]);
    harness.readRepo.findCurrentPlanIdForGym.mockResolvedValueOnce(PLAN_CURR);

    const r1 = mockResponse();
    const res = await harness.queryController.fetchPlans(ACTOR, {}, r1.res);
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.data[0]).toMatchObject({
        tier: 'GROWTH',
        monthlyPrice: 499900,
        monthlyPriceMinor: '499900',
        storageGb: 50,
        isCurrent: true,
        isPopular: false,
      });
    }

    const r2 = mockResponse();
    const rag = await harness.queryController.fetchPlans(ACTOR, { format: 'rag' }, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(String(rag)).toContain('Growth');
    expect(harness.readRepo.listPublicActivePlans).toHaveBeenCalledTimes(1);
  });

  it('submits upgradePlan request atomically with outbox event, cache bump, and idempotent replay', async () => {
    const harness = createSubPlansHarness(GYM_A, REQ_ID);
    harness.writeRepo.findCurrentPlanIdLocked.mockResolvedValueOnce(PLAN_CURR);

    const r1 = mockResponse();
    const first = await harness.commandController.upgradePlan(
      ACTOR,
      { planId: PLAN_PRO, note: 'Scaling to 10 branches' },
      IDEMP_KEY,
      undefined,
      r1.res,
    );
    expect(r1.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(first.data).toBeNull();
    expect(harness.inserted).toHaveLength(1);
    expect(harness.eventsAndAudits[0]?.eventName).toBe(SUB_PLANS_EVENTS.UPGRADE_REQUESTED);
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);

    const r2 = mockResponse();
    await harness.commandController.upgradePlan(
      ACTOR,
      { planId: PLAN_PRO, note: 'Scaling to 10 branches' },
      IDEMP_KEY,
      undefined,
      r2.res,
    );
    expect(r2.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect(harness.inserted).toHaveLength(1);
  });

  it('enforces 401, 404 inactive plan, 409 already current/pending, and safe 500s', async () => {
    const harness = createSubPlansHarness(GYM_A, REQ_ID);
    const { res } = mockResponse();

    await expect(harness.queryController.fetchPlans(undefined, {}, res)).rejects.toThrow(SubPlansUnauthenticatedException);
    await expect(harness.commandController.upgradePlan(undefined, { planId: PLAN_PRO }, IDEMP_KEY, undefined, res)).rejects.toThrow(SubPlansUnauthenticatedException);

    harness.writeRepo.existsPublicActivePlan.mockResolvedValueOnce(false);
    await expect(harness.orchestrator.requestUpgrade(ACTOR, { planId: PLAN_PRO }, undefined)).rejects.toThrow(SubPlansNotFoundException);

    harness.writeRepo.findCurrentPlanIdLocked.mockResolvedValueOnce(PLAN_PRO);
    await expect(harness.orchestrator.requestUpgrade(ACTOR, { planId: PLAN_PRO }, undefined)).rejects.toThrow(SubPlansAlreadyCurrentException);

    harness.writeRepo.hasPendingUpgradeRequest.mockResolvedValueOnce(true);
    await expect(harness.orchestrator.requestUpgrade(ACTOR, { planId: PLAN_PRO }, undefined)).rejects.toThrow(SubPlansUpgradePendingException);

    harness.readRepo.listPublicActivePlans.mockRejectedValueOnce(new Error('secret db error'));
    await expect(harness.queryService.listPlans({})).rejects.toThrow(SubPlansQueryFailedException);

    harness.writeRepo.insertUpgradeRequest.mockRejectedValueOnce(new Error('secret write error'));
    await expect(harness.orchestrator.requestUpgrade(ACTOR, { planId: PLAN_PRO }, undefined)).rejects.toThrow(SubPlansMutationFailedException);
  });
});
