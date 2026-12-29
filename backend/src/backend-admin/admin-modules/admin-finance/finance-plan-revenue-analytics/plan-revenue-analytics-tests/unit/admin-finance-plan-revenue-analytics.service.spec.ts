// RESPONSIBILITY: Unit tests for finance-plan-revenue-analytics period math, renewal rate, search/sort/page, cache, RAG, and errors.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  computeRenewalRate,
  resolvePlanRevenueWindow,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-domain/admin-finance-plan-revenue-analytics.domain';
import { PlanRevenueQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-dto/admin-finance-plan-revenue-analytics.dto';
import {
  PlanRevenueQueryFailedException,
  PlanRevenueUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-exceptions/admin-finance-plan-revenue-analytics.exceptions';
import { createPlanRevenueHarness } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-tests/harness/finance-plan-revenue-analytics.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '88888888-8888-4888-8888-888888888832';
const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

function makeRes(): { res: Response; headers: Record<string, string> } {
  const headers: Record<string, string> = {};
  const res = {
    status: jest.fn(() => res),
    setHeader: jest.fn((k: string, v: string) => { headers[k] = v; return res; }),
  } as unknown as Response;
  return { res, headers };
}

describe('finance-plan-revenue-analytics Service & Controller', () => {
  it('resolves period windows and computes safe renewal rates', () => {
    const fixed = new Date('2026-12-24T12:00:00.000Z');
    const q = resolvePlanRevenueWindow('THIS_QUARTER', 'Asia/Kolkata', fixed);
    expect(q.startDate).toBe('2026-10-01');
    expect(q.endDate).toBe('2026-12-31');

    expect(computeRenewalRate(1, 0)).toBe(0);
    expect(computeRenewalRate(1, 2)).toBe(50);
  });

  it('serves plan revenue JSON with search/sort/pagination, caches per period, and emits local RAG markdown', async () => {
    const h = createPlanRevenueHarness(GYM_ID, REQ_ID);
    h.readRepo.fetchPlanRevenueRows.mockResolvedValue([
      {
        id: '33333333-3333-4333-8333-333333333331',
        planName: 'Annual Gold',
        tier: 'GOLD',
        currency: 'INR',
        totalRevenueMinor: '300000',
        activeSubscriptions: 2,
        newSignups: 3,
        distinctMembers: 2,
        repeatMembers: 1,
      },
      {
        id: '33333333-3333-4333-8333-333333333332',
        planName: 'Monthly Bronze',
        tier: 'BRONZE',
        currency: 'INR',
        totalRevenueMinor: '100000',
        activeSubscriptions: 4,
        newSignups: 4,
        distinctMembers: 4,
        repeatMembers: 0,
      },
    ]);

    const r1 = makeRes();
    const res1 = await h.queryController.fetchPlanRevenue(ACTOR, { period: 'THIS_MONTH', sortKey: 'totalRevenue', sortDir: 'desc', page: 1, limit: 1 }, r1.res);
    const typed = res1 as Exclude<typeof res1, string>;
    expect(typed.data).toHaveLength(1);
    expect(typed.data[0]?.planName).toBe('Annual Gold');
    expect(typed.data[0]?.totalRevenueMinor).toBe('300000');
    expect(typed.data[0]?.renewalRate).toBe(50);
    expect(typed.meta).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });

    const r2 = makeRes();
    const rag = await h.queryController.fetchPlanRevenue(ACTOR, { period: 'THIS_MONTH', search: 'gold', format: 'rag' }, r2.res);
    expect(h.readRepo.fetchPlanRevenueRows).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(rag as string).toContain('# Plan Revenue Analytics');
    expect(rag as string).toContain('Annual Gold (GOLD): revenueMinor=300000 INR');
    expect(rag as string).not.toContain('Monthly Bronze');
  });

  it('rejects unauthenticated (401) and masks unexpected query errors (500)', async () => {
    const h = createPlanRevenueHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchPlanRevenue(undefined, {}, r.res)).rejects.toThrow(PlanRevenueUnauthenticatedException);
    h.readRepo.fetchPlanRevenueRows.mockRejectedValueOnce(new Error('db fail'));
    await expect(h.queryController.fetchPlanRevenue(ACTOR, {}, r.res)).rejects.toThrow(PlanRevenueQueryFailedException);
    expect(new PlanRevenueQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('validates PlanRevenueQueryDto and forbids non-whitelisted fields', async () => {
    const valid = plainToInstance(PlanRevenueQueryDto, {
      period: 'THIS_QUARTER',
      search: 'Gold',
      sortKey: 'totalRevenue',
      sortDir: 'desc',
      page: '1',
      limit: '25',
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(PlanRevenueQueryDto, {
      period: 'INVALID',
      sortKey: 'password',
      sortDir: 'up',
      page: '0',
      limit: '500',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['period', 'sortKey', 'sortDir', 'page', 'limit']));

    const extra = plainToInstance(PlanRevenueQueryDto, {
      period: 'THIS_MONTH',
      gymId: GYM_ID,
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
