// RESPONSIBILITY: Unit tests for billing-usage-analytics domain helpers, query/RAG caching, upgrade orchestration, idempotency, and error paths.
// FLOW: Jest -> offline 6-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';
import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';

import {
  deriveUsagePlanTier,
  normalizeUsagePlanTier,
  roundGb,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-domain/admin-billing-usage-analytics.domain';
import {
  UsageAlreadyCurrentException,
  UsageInvalidTierException,
  UsageMutationFailedException,
  UsageNotFoundException,
  UsagePlanNotFoundException,
  UsageQueryFailedException,
  UsageUnauthenticatedException,
  UsageUpgradePendingException,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';
import { createUsageAnalyticsHarness } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-tests/harness/billing-usage-analytics.harness';

import type { UsageSubscriptionRawRow } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '88888888-8888-4888-8888-888888888881';
const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

const ACTIVE_SUB: UsageSubscriptionRawRow = {
  id: '66666666-6666-4666-8666-666666666661',
  plan_id: '77777777-7777-4777-8777-777777777771',
  plan_code: 'GROWTH_MONTHLY',
  plan_name: 'Growth Plan',
  price_minor: '499900',
  currency: 'INR',
  expires_at: '2027-01-15T00:00:00.000Z',
  member_limit: 500,
  max_staff: 25,
  branch_limit: 5,
  db_limit_gb: '10',
  binary_limit_gb: '15.5',
};

function makeRes(): { res: Response; headers: Record<string, string>; getStatus: () => number } {
  const headers: Record<string, string> = {};
  let statusCode = HttpStatus.OK;
  const res = {
    status: jest.fn((code: number) => { statusCode = code; return res; }),
    setHeader: jest.fn((k: string, v: string) => { headers[k] = v; return res; }),
  } as unknown as Response;
  return { res, headers, getStatus: () => statusCode };
}

describe('billing-usage-analytics Service & Controllers', () => {
  it('normalizes valid tiers, rejects unknown tiers, derives tier from code, and rounds GB safely', () => {
    expect(normalizeUsagePlanTier('Growth')).toBe('GROWTH');
    expect(normalizeUsagePlanTier('  pro ')).toBe('PRO');
    expect(() => normalizeUsagePlanTier('ULTIMATE')).toThrow(UsageInvalidTierException);
    expect(deriveUsagePlanTier('ENT_PLAN')).toBe('STARTER');
    expect(deriveUsagePlanTier('SAAS_ENTERPRISE_ANNUAL')).toBe('ENTERPRISE');
    expect(deriveUsagePlanTier('SAAS_PRO')).toBe('PRO');
    expect(deriveUsagePlanTier('GROWTH_M')).toBe('GROWTH');
    expect(roundGb('3.456')).toBe(3.46);
    expect(roundGb(-2)).toBe(0);
    expect(roundGb(null)).toBe(0);
  });

  it('serves GET /usage JSON with Redis cache hit, live plans, real counts, minor units, and @RagResponse metadata', async () => {
    const h = createUsageAnalyticsHarness(GYM_ID, REQ_ID);
    h.readRepo.findActiveSubscription.mockResolvedValue(ACTIVE_SUB);
    h.readRepo.fetchActivePlans.mockResolvedValue([
      {
        id: '77777777-7777-4777-8777-777777777771',
        code: 'GROWTH_MONTHLY',
        name: 'Growth Plan',
        price_minor: '499900',
        currency: 'INR',
        billing_cycle: 'MONTHLY',
        member_limit: 500,
        max_staff: 25,
        branch_limit: 5,
        db_limit_gb: '10',
        binary_limit_gb: '15.5',
      },
      {
        id: '77777777-7777-4777-8777-777777777773',
        code: 'SA-DASH-ENT',
        name: 'Enterprise Annual',
        price_minor: '11999900',
        currency: 'INR',
        billing_cycle: 'ANNUAL',
        member_limit: 5000,
        max_staff: 50,
        branch_limit: 25,
        db_limit_gb: null,
        binary_limit_gb: null,
      },
    ]);
    h.readRepo.fetchUsageMeters.mockResolvedValue([
      { metric_key: 'SMS_SENT', metric_value: '850', period_date: '2026-12-24' },
      { metric_key: 'SMS_LIMIT', metric_value: '1000', period_date: '2026-12-24' },
      { metric_key: 'DATABASE_GB', metric_value: '4', period_date: '2026-12-24' },
      { metric_key: 'MEDIA_GB', metric_value: '11', period_date: '2026-12-24' },
      { metric_key: 'API_CALLS_TODAY', metric_value: '1200', period_date: '2026-12-24' },
      { metric_key: 'API_CALLS_LIMIT', metric_value: '10000', period_date: '2026-12-24' },
      { metric_key: 'ACTIVE_MEMBERS', metric_value: '120', period_date: '2026-12-23' },
      { metric_key: 'SMS_SENT', metric_value: '800', period_date: '2026-12-23' },
    ]);
    h.readRepo.fetchTenantResourceCounts.mockResolvedValue({
      activeMembers: 125,
      staffCount: 12,
      branchCount: 3,
    });

    const r1 = makeRes();
    const jsonRes = await h.queryController.fetchMyUsage(ACTOR, {}, r1.res);
    expect(typeof jsonRes).toBe('object');
    const typed = jsonRes as Exclude<typeof jsonRes, string>;
    expect(typed.data.monthlyPriceMinor).toBe('499900');
    expect(typed.data.currency).toBe('INR');
    expect(typed.data.planTier).toBe('GROWTH');
    expect(typed.data.storageLimitGb).toBe(25.5);
    expect(typed.data.activeMembers).toBe(125);
    expect(typed.data.staffCount).toBe(12);
    expect(typed.data.branchCount).toBe(3);
    expect(typed.data.usageHistory).toHaveLength(2);
    expect(typed.data.usageHistory[0]?.date).toBe('2026-12-23');
    expect(typed.data.usageHistory[1]?.storageUsedGb).toBe(15);
    expect(typed.data.plans).toHaveLength(2);
    expect(typed.data.plans[0]?.isCurrent).toBe(true);
    expect(typed.data.plans[1]?.planTier).toBe('ENTERPRISE');
    expect(typed.data.plans[1]?.billingCycle).toBe('ANNUAL');
    expect(typed.data.plans[1]?.priceMinor).toBe(11999900);

    const ragMapper = Reflect.getMetadata(
      RAG_RESPONSE_METADATA_KEY,
      h.queryController.fetchMyUsage,
    ) as ((payload: unknown) => string) | undefined;
    expect(typeof ragMapper).toBe('function');
    expect(ragMapper?.(typed)).toContain('# Tenant Usage Analytics — Growth Plan (GROWTH)');

    const r2 = makeRes();
    const ragRes = await h.queryController.fetchMyUsage(ACTOR, { format: 'rag' }, r2.res);
    expect(h.readRepo.findActiveSubscription).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(typeof ragRes).toBe('string');
    expect(ragRes as string).toContain('# Tenant Usage Analytics — Growth Plan (GROWTH)');
    expect(ragRes as string).toContain('Monthly Price (Minor): 499900 INR');
  });

  it('rejects unauthenticated access, missing subscription (404), and masks unexpected query failures (500)', async () => {
    const h = createUsageAnalyticsHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchMyUsage(undefined, {}, r.res)).rejects.toThrow(UsageUnauthenticatedException);
    await expect(h.queryController.fetchMyUsage(ACTOR, {}, r.res)).rejects.toThrow(UsageNotFoundException);

    h.readRepo.findActiveSubscription.mockRejectedValue(new Error('pg timeout'));
    await expect(h.queryController.fetchMyUsage(ACTOR, {}, r.res)).rejects.toThrow(UsageQueryFailedException);
  });

  it('creates PENDING upgrade request (201), emits outbox+audit, bumps cache version, and replays with X-Cache: IDEMPOTENCY_HIT', async () => {
    const h = createUsageAnalyticsHarness(GYM_ID, REQ_ID);
    const idemKey = '44444444-4444-4444-8444-444444444441';

    const r1 = makeRes();
    const first = await h.commandController.requestUpgrade(ACTOR, { planName: 'Pro' }, idemKey, undefined, r1.res);
    expect(r1.getStatus()).toBe(HttpStatus.CREATED);
    expect(r1.headers[HTTP_HEADERS.X_CACHE]).toBeUndefined();
    expect(first.data.planName).toBe('PRO');
    expect(first.data.status).toBe('PENDING');
    expect(h.insertedUpgrades).toHaveLength(1);
    expect(h.eventsAndAudits).toHaveLength(1);
    expect(h.eventsAndAudits[0]?.eventName).toBe('BILLING.USAGE.UPGRADE_REQUESTED');
    expect(h.redisCache.set).toHaveBeenCalledWith(
      `admin_usage_analytics:${GYM_ID}:ver`,
      expect.any(String),
      expect.any(Number),
    );

    const r2 = makeRes();
    const second = await h.commandController.requestUpgrade(ACTOR, { planName: 'Pro' }, idemKey, undefined, r2.res);
    expect(r2.headers[HTTP_HEADERS.X_CACHE]).toBe(CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    expect(second.data.requestId).toBe(first.data.requestId);
    expect(h.insertedUpgrades).toHaveLength(1);
  });

  it('enforces unauthenticated (401), plan not found (404), current plan (409), pending request (409), and safe 500', async () => {
    const h = createUsageAnalyticsHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.commandController.requestUpgrade(undefined, { planName: 'PRO' }, 'k0', undefined, r.res)).rejects.toThrow(UsageUnauthenticatedException);

    h.writeRepo.findPublicPlanIdByTier.mockResolvedValueOnce(null);
    await expect(h.commandController.requestUpgrade(ACTOR, { planName: 'PRO' }, 'k1', undefined, r.res)).rejects.toThrow(UsagePlanNotFoundException);

    h.writeRepo.findPublicPlanIdByTier.mockResolvedValueOnce('77777777-7777-4777-8777-777777777771');
    await expect(h.commandController.requestUpgrade(ACTOR, { planName: 'GROWTH' }, 'k2', undefined, r.res)).rejects.toThrow(UsageAlreadyCurrentException);

    h.writeRepo.hasPendingUpgradeRequest.mockResolvedValueOnce(true);
    await expect(h.commandController.requestUpgrade(ACTOR, { planName: 'PRO' }, 'k3', undefined, r.res)).rejects.toThrow(UsageUpgradePendingException);

    h.writeRepo.insertUpgradeRequest.mockRejectedValueOnce(new Error('db write boom'));
    await expect(h.commandController.requestUpgrade(ACTOR, { planName: 'PRO' }, 'k4', undefined, r.res)).rejects.toThrow(UsageMutationFailedException);
  });

  it('blocks downgrade upgrade-request with 409 USAGE.QUOTA.EXCEEDED when current tenant usage exceeds target plan limits (CMP-005 / BUG-0283)', async () => {
    const h = createUsageAnalyticsHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    const masterQuery = jest.fn(async (sql: string) => {
      if (sql.includes('platform_saas_plans')) {
        return [{ member_limit: 50, max_staff: 5, branch_limit: 1 }];
      }
      return [];
    });
    const tenantQuery = jest.fn(async () => [{ members: 62, staff: 4, branches: 1 }]);
    const uow = {
      execute: jest.fn(async (_ds: unknown, work: (s: unknown) => Promise<unknown>) =>
        work({ manager: { query: masterQuery }, onAfterCommit: jest.fn() }),
      ),
    };
    const orch = new (h.orchestrator.constructor as new (...args: unknown[]) => typeof h.orchestrator)(
      { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      { getDataSource: async () => ({}) },
      uow,
      { executeOnce: async (_o: unknown, fn: () => Promise<unknown>) => ({ ...(await fn() as object), replayed: false }) },
      h.writeRepo,
      h.redisCache,
      { getCurrentTenantDataSource: async () => ({ query: tenantQuery }) },
    );

    await expect(orch.requestUpgrade(ACTOR, { planName: 'STARTER' }, 'k-quota-1')).rejects.toMatchObject({
      status: HttpStatus.CONFLICT,
      response: expect.objectContaining({ errorCode: 'USAGE.QUOTA.EXCEEDED' }),
    });
    expect(h.insertedUpgrades).toHaveLength(0);

    tenantQuery.mockResolvedValueOnce([{ members: 40, staff: 5, branches: 1 }]);
    const okRes = await orch.requestUpgrade(ACTOR, { planName: 'STARTER' }, 'k-quota-2');
    expect(okRes.statusCode).toBe(HttpStatus.CREATED);
    expect(h.insertedUpgrades).toHaveLength(1);
  });
});
