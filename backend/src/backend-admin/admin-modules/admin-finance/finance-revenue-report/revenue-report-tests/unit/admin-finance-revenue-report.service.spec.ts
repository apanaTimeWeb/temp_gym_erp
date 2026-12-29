// RESPONSIBILITY: Unit tests for finance-revenue-report windows, trends, Rule 118 parity, caching, RAG, refs, and errors.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  buildRevenueDateWindow,
  computeRevenueTrend,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-domain/admin-finance-revenue-report.domain';
import { RevenueReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-dto/admin-finance-revenue-report.dto';
import {
  RevenueReportBranchNotFoundException,
  RevenueReportInvalidRangeException,
  RevenueReportQueryFailedException,
  RevenueReportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-exceptions/admin-finance-revenue-report.exceptions';
import { createRevenueReportHarness } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-tests/harness/finance-revenue-report.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_ID = '11111111-1111-4111-8111-111111111111';
const REQ_ID = '88888888-8888-4888-8888-888888888834';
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

describe('finance-revenue-report Service & Controller', () => {
  it('validates date windows and computes canonical UP/DOWN/FLAT trends', () => {
    const win = buildRevenueDateWindow('2026-12-01', '2026-12-31', 'Asia/Kolkata');
    expect(win.fromMonth).toBe('2026-12');
    expect(win.prevTo).toBe('2026-11-30');
    expect(() => buildRevenueDateWindow('2026-12-31', '2026-12-01', 'Asia/Kolkata')).toThrow(RevenueReportInvalidRangeException);
    expect(() => buildRevenueDateWindow('2025-01-01', '2026-12-31', 'Asia/Kolkata')).toThrow(RevenueReportInvalidRangeException);

    expect(computeRevenueTrend(150n, 100n)).toEqual({ trend: 'UP', trendPercent: 50 });
    expect(computeRevenueTrend(80n, 100n)).toEqual({ trend: 'DOWN', trendPercent: -20 });
    expect(computeRevenueTrend(100n, 100n)).toEqual({ trend: 'FLAT', trendPercent: 0 });
    expect(computeRevenueTrend(100n, 0n)).toEqual({ trend: 'UP', trendPercent: 100 });
  });

  it('serves Rule 118 revenue report JSON with separate methods, caches response, serves local RAG, and lists refs', async () => {
    const h = createRevenueReportHarness(GYM_ID, REQ_ID);
    h.readRepo.fetchRevenueByGym.mockResolvedValue([
      {
        gymId: BR_ID,
        gymName: 'Downtown Main',
        currency: 'INR',
        grossRevenueMinor: '200000',
        refundsMinor: '20000',
        prevGrossRevenueMinor: '100000',
        prevRefundsMinor: '0',
        approvedExpensesMinor: '50000',
        paidPayrollMinor: '30000',
      },
    ]);
    h.readRepo.fetchOperationalKpis.mockResolvedValue({ currency: 'INR', totalMembers: 10, newMembers: 2, avgAttendanceRate: 85.5 });
    h.breakdownRepo.fetchRevenueByMethod.mockResolvedValue([
      { method: 'UPI', amountMinor: '120000', count: 2 },
      { method: 'CASH', amountMinor: '80000', count: 1 },
    ]);
    h.breakdownRepo.fetchRevenueByPlan.mockResolvedValue([{ planName: 'Annual Gold', amountMinor: '150000', count: 1 }]);
    h.breakdownRepo.fetchMonthlyRevenue.mockResolvedValue([
      { month: '2026-12', grossRevenueMinor: '200000', refundsMinor: '20000', approvedExpensesMinor: '50000', paidPayrollMinor: '30000' },
    ]);
    h.readRepo.listBranchReferences.mockResolvedValue([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);

    const r1 = makeRes();
    const res1 = await h.queryController.fetchRevenueReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' }, r1.res);
    const typed = res1 as Exclude<typeof res1, string>;
    expect(typed.data.revenueByGym[0]?.revenueMinor).toBe('180000');
    expect(typed.data.revenueByGym[0]?.expensesMinor).toBe('80000');
    expect(typed.data.revenueByGym[0]?.profitMinor).toBe('100000');
    expect(typed.data.revenueByGym[0]?.trend).toBe('UP');
    expect(typed.data.revenueByGym[0]?.trendPercent).toBe(80);
    expect(typed.data.revenueByMethod.map((m) => m.method)).toEqual(['UPI', 'CASH']);
    expect(typed.data.monthlyRevenue[0]?.profitMinor).toBe('100000');
    expect(typed.data.kpis.netProfitMinor).toBe('100000');

    const r2 = makeRes();
    const rag = await h.queryController.fetchRevenueReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', format: 'rag' }, r2.res);
    expect(h.readRepo.fetchRevenueByGym).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(rag as string).toContain('# Revenue Report (INR)');
    expect(rag as string).toContain('UPI=120000(2), CASH=80000(1)');

    const refs = await h.queryController.listBranchReferences(ACTOR);
    expect(refs.data).toEqual([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);
  });

  it('rejects unauthenticated (401), foreign branch (404), and masks unexpected query errors (500)', async () => {
    const h = createRevenueReportHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchRevenueReport(undefined, { from: '2026-12-01', to: '2026-12-31' }, r.res)).rejects.toThrow(RevenueReportUnauthenticatedException);
    await expect(h.queryController.listBranchReferences(undefined)).rejects.toThrow(RevenueReportUnauthenticatedException);

    h.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchRevenueReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', branchId: BR_ID }, r.res)).rejects.toThrow(RevenueReportBranchNotFoundException);

    h.readRepo.fetchRevenueByGym.mockRejectedValueOnce(new Error('pg fail'));
    await expect(h.queryController.fetchRevenueReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' }, r.res)).rejects.toThrow(RevenueReportQueryFailedException);
    expect(new RevenueReportQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('validates RevenueReportQueryDto and forbids unknown fields', async () => {
    const valid = plainToInstance(RevenueReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: BR_ID,
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(RevenueReportQueryDto, {
      from: 'bad',
      to: '2026/12/31',
      branchId: 'invalid',
      format: 'pdf',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['from', 'to', 'branchId', 'format']));

    const extra = plainToInstance(RevenueReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      gymId: GYM_ID,
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
