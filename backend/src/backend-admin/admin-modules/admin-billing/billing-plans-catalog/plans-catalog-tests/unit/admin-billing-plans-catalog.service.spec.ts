// RESPONSIBILITY: Unit tests for plans minor-unit/currency mapping, tax BPS conversion, active-subscription delete 409, duplicate code 409, afterCommit cache invalidation, and RAG.
// FLOW: Jest -> createPlansHarness() -> deterministic assertions (zero skipped tests).

import { HttpStatus } from '@nestjs/common';

import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  PLANS_ERROR_CODES,
  PLANS_EVENTS,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';
import {
  assertIsoCurrency,
  normalizePlanFeatures,
  resolveTaxRateBps,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-domain/admin-billing-plans-catalog.domain';
import {
  PlansDuplicateCodeException,
  PlansInvalidCodeException,
  PlansInvalidCurrencyException,
  PlansInvalidFeaturesException,
  PlansInvalidIdException,
  PlansInvalidNameException,
  PlansInvalidTaxRateException,
  PlansInUseException,
  PlansNotFoundException,
  PlansQueryFailedException,
  PlansUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-exceptions/admin-billing-plans-catalog.exceptions';
import {
  mapPlanDetailToRag,
  mapPlansListToRag,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-mappers/admin-billing-plans-catalog-rag.mapper';
import { MembershipPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-repositories/membership-plan.entity';
import { AdminBillingPlansCatalogChangeRequestsService } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-services/admin-billing-plans-catalog-change-requests.service';
import { PLANS_MOCK_SCENARIOS } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-tests/fixtures/admin-billing-plans-catalog-mock-scenarios';
import { createPlansHarness } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-tests/harness/billing-plans-catalog.harness';

import type { RawPlanRow } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const PLAN_ID = '22222222-2222-4222-8222-222222222222';
const REQ_ID = '33333333-3333-4333-8333-333333333333';
const IDEM_KEY = '44444444-4444-4444-8444-444444444444';

const ACTOR: AuthenticatedActor = {
  userId: '55555555-5555-4555-8555-555555555555',
  role: 'ADMIN' as AuthenticatedActor['role'],
  deviceSessionId: '66666666-6666-4666-8666-666666666666',
  permVersion: 1,
};

function makeRawPlan(overrides: Partial<RawPlanRow> = {}): RawPlanRow {
  return {
    id: PLAN_ID,
    gym_id: GYM_ID,
    code: 'GOLD_PRO',
    name: 'Gold Pro',
    description: 'Full access',
    duration_days: 30,
    price_minor: 200000,
    currency: 'INR',
    is_active: true,
    tier: MembershipPlanTier.GOLD,
    price_1_month_minor: 200000,
    price_3_month_minor: 550000,
    price_6_month_minor: 1000000,
    price_12_month_minor: 1800000,
    price_custom_minor: null,
    features: ['All equipment', 'Locker'],
    freeze_allowed: true,
    joining_fee_minor: 150000,
    pt_sessions_included: 2,
    tax_rate_bps: 1800,
    ...overrides,
  };
}

function makeRes(): { res: Response; status: jest.Mock; setHeader: jest.Mock } {
  const status = jest.fn();
  const setHeader = jest.fn();
  return { res: { status, setHeader } as unknown as Response, status, setHeader };
}

describe('AdminBillingPlansCatalog Unit & Orchestrator Tests', () => {
  it('maps minor units, currency, taxRateBps, hashes search cache key, and produces RAG markdown', async () => {
    const readRepo = { findPaginated: jest.fn().mockResolvedValue({ rows: [makeRawPlan()], total: 1 }) };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('cache-k'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { queryController } = await createPlansHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo, redisCache,
    });

    const list = await queryController.fetchAllPlans(ACTOR, { page: 1, limit: 10, search: 'Gold Pro' });
    const plan = list.data[0];
    expect(plan?.price1MonthMinor).toBe(200000);
    expect(plan?.currency).toBe('INR');
    expect(plan?.taxRateBps).toBe(1800);
    expect(plan?.taxRate).toBe(18);
    expect(redisCache.buildKey.mock.calls[1]?.[2]).not.toContain('Gold Pro');
    expect(mapPlansListToRag(list.data)).toContain('TaxBPS: 1800');
    expect(mapPlanDetailToRag(plan!)).toContain('INR');
  });

  it('validates unauth, UUIDs, DB errors, currency, tax BPS, feature sanitization, and 8 scenarios', async () => {
    const readRepo = {
      findPaginated: jest.fn().mockRejectedValue(new Error('raw pg error')),
      findById: jest.fn().mockResolvedValue(null),
    };
    const redisCache = {
      buildKey: jest.fn().mockReturnValue('k'),
      get: jest.fn().mockResolvedValue({ status: CACHE_HEADER_VALUES.MISS, value: null }),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { queryController } = await createPlansHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      readRepo, redisCache,
    });

    await expect(queryController.fetchAllPlans(undefined, {})).rejects.toBeInstanceOf(PlansUnauthenticatedException);
    await expect(queryController.fetchAllPlans(ACTOR, {})).rejects.toBeInstanceOf(PlansQueryFailedException);
    await expect(queryController.fetchPlanById(ACTOR, 'bad-uuid', {})).rejects.toBeInstanceOf(PlansInvalidIdException);
    await expect(queryController.fetchPlanById(ACTOR, PLAN_ID, {})).rejects.toBeInstanceOf(PlansNotFoundException);

    expect(assertIsoCurrency(' usd ')).toBe('USD');
    expect(() => assertIsoCurrency('RUPEE')).toThrow(PlansInvalidCurrencyException);
    expect(resolveTaxRateBps(undefined, 18.5)).toBe(1850);
    expect(() => resolveTaxRateBps(12000)).toThrow(PlansInvalidTaxRateException);
    expect(normalizePlanFeatures(['<b>Pool</b>', 'Pool', '  Sauna  '])).toEqual(['Pool', 'Sauna']);
    expect(Object.keys(PLANS_MOCK_SCENARIOS)).toHaveLength(8);
    expect(PLANS_MOCK_SCENARIOS.SERVER_500.errorCode).toBe(PLANS_ERROR_CODES.QUERY_FAILED);
  });

  it('creates plan with outbox + afterCommit invalidation + replay header, and blocks delete when in use', async () => {
    const afterCommit: Array<() => Promise<void> | void> = [];
    const readRepo = {
      findById: jest.fn().mockResolvedValue(makeRawPlan()),
      countBlockingSubscriptions: jest.fn().mockResolvedValueOnce(3).mockResolvedValueOnce(0),
    };
    const writeRepo = {
      insertPlan: jest.fn().mockResolvedValueOnce(PLAN_ID).mockRejectedValueOnce({ code: '23505' }),
      lockActiveById: jest.fn().mockResolvedValue({ id: PLAN_ID, code: 'GOLD_PRO', tier: MembershipPlanTier.GOLD, isActive: true }),
      softDeletePlan: jest.fn().mockResolvedValue(1),
      recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
    };
    const unitOfWork = {
      execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: (h: () => Promise<void> | void) => void }) => Promise<unknown>) => {
        const out = await fn({ manager: {}, onAfterCommit: (h) => afterCommit.push(h) });
        for (const h of afterCommit.splice(0)) await h();
        return out;
      }),
    };
    const idempotency = {
      executeOnce: jest
        .fn()
        .mockImplementationOnce(async (_i: unknown, act: () => Promise<{ statusCode: number; body: Record<string, unknown> }>) => ({ replayed: false, ...(await act()) }))
        .mockResolvedValueOnce({ replayed: true, statusCode: HttpStatus.CREATED, body: { success: true, message: 'ok', data: {}, requestId: REQ_ID } })
        .mockImplementation(async (_i: unknown, act: () => Promise<unknown>) => act()),
    };
    const redisCache = {
      buildKey: jest.fn((ns: string, g: string, id: string) => `${ns}:${g}:${id}`),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const { commandController } = await createPlansHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork, idempotency, readRepo, writeRepo, redisCache,
    });

    const dto = {
      name: 'Gold Pro', tier: MembershipPlanTier.GOLD, currency: 'INR',
      price1Month: 200000, price3Month: 550000, price6Month: 1000000, price12Month: 1800000,
      features: ['All equipment'], taxRate: 18,
    };
    const r1 = makeRes();
    await commandController.createPlan(ACTOR, dto, IDEM_KEY, undefined, r1.res);
    expect(r1.status).toHaveBeenCalledWith(HttpStatus.CREATED);
    expect(writeRepo.recordEventAndAudit).toHaveBeenCalledWith(
      expect.anything(), expect.objectContaining({ eventName: PLANS_EVENTS.CREATED, gymId: GYM_ID }),
    );
    expect(redisCache.set).toHaveBeenCalledTimes(1);

    const r2 = makeRes();
    await commandController.createPlan(ACTOR, dto, IDEM_KEY, undefined, r2.res);
    expect(r2.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);

    await expect(commandController.createPlan(ACTOR, dto, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansDuplicateCodeException);
    await expect(commandController.deletePlan(ACTOR, { id: PLAN_ID }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInUseException);
    const delOk = await commandController.deletePlan(ACTOR, { id: PLAN_ID }, IDEM_KEY, undefined, makeRes().res);
    expect(delOk.data).toBeNull();
  });

  it('rejects HTML-only name/code/features after sanitization (BUG-0380) and skips outbox on empty update (BUG-0381)', async () => {
    const readRepo = { findById: jest.fn().mockResolvedValue(makeRawPlan()) };
    const writeRepo = {
      lockActiveById: jest.fn().mockResolvedValue({ id: PLAN_ID, code: 'GOLD_PRO', tier: MembershipPlanTier.GOLD, isActive: true }),
      updatePlan: jest.fn(),
      recordEventAndAudit: jest.fn(),
    };
    const unitOfWork = {
      execute: jest.fn().mockImplementation(async (_ds: unknown, fn: (s: { manager: unknown; onAfterCommit: (h: () => void) => void }) => Promise<unknown>) =>
        fn({ manager: {}, onAfterCommit: jest.fn() })),
    };
    const idempotency = {
      executeOnce: jest.fn().mockImplementation(async (_i: unknown, act: () => Promise<unknown>) => act()),
    };
    const { commandController } = await createPlansHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork, idempotency, readRepo, writeRepo,
    });
    const base = {
      name: 'Gold Pro', tier: MembershipPlanTier.GOLD, currency: 'INR',
      price1Month: 200000, price3Month: 550000, price6Month: 1000000, price12Month: 1800000,
      features: ['Gym Access'],
    };

    await expect(commandController.createPlan(ACTOR, { ...base, name: '<b></b>' }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInvalidNameException);
    await expect(commandController.createPlan(ACTOR, { ...base, code: '<b></b>' }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInvalidCodeException);
    await expect(commandController.createPlan(ACTOR, { ...base, features: ['<b></b>'] }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInvalidFeaturesException);
    await expect(commandController.updatePlan(ACTOR, { id: PLAN_ID, name: '<b></b>' }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInvalidNameException);
    await expect(commandController.updatePlan(ACTOR, { id: PLAN_ID, features: ['   '] }, IDEM_KEY, undefined, makeRes().res)).rejects.toBeInstanceOf(PlansInvalidFeaturesException);

    const noopRes = await commandController.updatePlan(ACTOR, { id: PLAN_ID }, IDEM_KEY, undefined, makeRes().res);
    expect(noopRes.data.id).toBe(PLAN_ID);
    expect(writeRepo.updatePlan).not.toHaveBeenCalled();
    expect(writeRepo.recordEventAndAudit).not.toHaveBeenCalled();
  });

  it('rejects approving change request with 409 MEMBERSHIP.CHANGE_REQUEST.NOT_APPLICABLE when subscription state blocks apply', async () => {
    const manager = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes('FROM "membership_change_requests"')) {
          return [{ id: PLAN_ID, branch_id: GYM_ID, subscription_id: PLAN_ID, requested_plan_id: null, request_type: 'FREEZE', status: 'PENDING' }];
        }
        if (sql.includes('FROM "member_subscriptions"')) {
          return [{ id: PLAN_ID, member_id: GYM_ID, start_date: '2026-12-01', paid_minor: 100000, status: 'CANCELLED' }];
        }
        return [];
      }),
      insert: jest.fn().mockResolvedValue({}),
    };
    const svc = new AdminBillingPlansCatalogChangeRequestsService(
      { getGymId: () => GYM_ID, getRequestId: () => REQ_ID } as never,
      { getCurrentTenantDataSource: async () => ({}) } as never,
      { execute: async (_ds: unknown, fn: (s: { manager: unknown }) => Promise<unknown>) => fn({ manager }) } as never,
      { executeOnce: async (_in: unknown, fn: () => Promise<unknown>) => fn() } as never,
    );
    await expect(
      svc.decideChangeRequest(ACTOR, PLAN_ID, 'APPROVED', IDEM_KEY),
    ).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ errorCode: 'MEMBERSHIP.CHANGE_REQUEST.NOT_APPLICABLE' }),
    });
  });
});
