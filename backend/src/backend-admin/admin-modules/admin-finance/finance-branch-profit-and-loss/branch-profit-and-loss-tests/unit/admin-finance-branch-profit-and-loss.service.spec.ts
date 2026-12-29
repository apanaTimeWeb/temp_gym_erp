// RESPONSIBILITY: Unit tests for finance-branch-profit-and-loss domain math, Rule 118 P&L parity, filtering/sorting, caching, RAG, and errors.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  classifyPnlStatus,
  computeMarginPct,
  resolveBranchPnlWindow,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-domain/admin-finance-branch-profit-and-loss.domain';
import { BranchPnlQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-dto/admin-finance-branch-profit-and-loss.dto';
import {
  BranchPnlQueryFailedException,
  BranchPnlUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-exceptions/admin-finance-branch-profit-and-loss.exceptions';
import { createBranchPnlHarness } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-tests/harness/finance-branch-profit-and-loss.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '88888888-8888-4888-8888-888888888830';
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

describe('finance-branch-profit-and-loss Service & Controller', () => {
  it('resolves period windows, clamps margins [-100,100], and classifies statuses', () => {
    const fixed = new Date('2026-12-24T12:00:00.000Z');
    const q4 = resolveBranchPnlWindow('Q4', 'Asia/Kolkata', fixed);
    expect(q4.startDate).toBe('2026-10-01');
    expect(q4.endDate).toBe('2026-12-31');
    expect(q4.prevEndDate).toBe('2026-09-30');

    expect(computeMarginPct(0n, 500n)).toBe(-100);
    expect(computeMarginPct(0n, 0n)).toBe(0);
    expect(computeMarginPct(1000n, 600n)).toBe(40);
    expect(computeMarginPct(100n, 500n)).toBe(-100);

    expect(classifyPnlStatus(10n)).toBe('PROFITABLE');
    expect(classifyPnlStatus(0n)).toBe('BREAKEVEN');
    expect(classifyPnlStatus(-10n)).toBe('LOSS');
  });

  it('computes Rule 118 P&L parity, filters/sorts, caches per period, and serves local Markdown RAG', async () => {
    const h = createBranchPnlHarness(GYM_ID, REQ_ID);
    h.readRepo.fetchBranchPnlRows.mockResolvedValue([
      {
        branchId: '11111111-1111-4111-8111-111111111111',
        branchName: 'Downtown Main',
        location: 'Mumbai',
        currency: 'INR',
        grossRevenueMinor: '100000',
        refundsMinor: '20000',
        expensesMinor: '50000',
        prevGrossRevenueMinor: '80000',
        prevRefundsMinor: '0',
        prevExpensesMinor: '60000',
        membershipMinor: '50000',
        ptMinor: '10000',
        productsMinor: '5000',
        rentMinor: '30000',
        salariesMinor: '10000',
        utilitiesMinor: '5000',
        maintenanceMinor: '2000',
        marketingMinor: '3000',
      },
      {
        branchId: '22222222-2222-4222-8222-222222222222',
        branchName: 'Westside Gym',
        location: 'Pune',
        currency: 'INR',
        grossRevenueMinor: '40000',
        refundsMinor: '0',
        expensesMinor: '60000',
        prevGrossRevenueMinor: '50000',
        prevRefundsMinor: '0',
        prevExpensesMinor: '50000',
        membershipMinor: '40000',
        ptMinor: '0',
        productsMinor: '0',
        rentMinor: '40000',
        salariesMinor: '20000',
        utilitiesMinor: '0',
        maintenanceMinor: '0',
        marketingMinor: '0',
      },
    ]);

    const r1 = makeRes();
    const res1 = await h.queryController.fetchBranchPnl(ACTOR, { period: 'THIS_MONTH', sortKey: 'netProfit', sortDir: 'desc' }, r1.res);
    const typed1 = res1 as Exclude<typeof res1, string>;
    expect(typed1.data).toHaveLength(2);
    expect(typed1.data[0]?.branchName).toBe('Downtown Main');
    expect(typed1.data[0]?.revenueMinor).toBe('80000');
    expect(typed1.data[0]?.netProfitMinor).toBe('30000');
    expect(typed1.data[0]?.marginPct).toBe(37.5);
    expect(typed1.data[0]?.momDelta).toBe(12.5);
    expect(typed1.data[0]?.revenueBreakdown.other).toBe(15000);
    expect(typed1.data[1]?.status).toBe('LOSS');

    const r2 = makeRes();
    const rag = await h.queryController.fetchBranchPnl(ACTOR, { period: 'THIS_MONTH', status: 'LOSS', format: 'rag' }, r2.res);
    expect(h.readRepo.fetchBranchPnlRows).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(rag as string).toContain('# Branch Profit & Loss Report');
    expect(rag as string).toContain('Westside Gym (Pune): status=LOSS');
    expect(rag as string).not.toContain('Downtown Main');
  });

  it('rejects unauthenticated (401) and masks unexpected query failures (500)', async () => {
    const h = createBranchPnlHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchBranchPnl(undefined, {}, r.res)).rejects.toThrow(BranchPnlUnauthenticatedException);
    h.readRepo.fetchBranchPnlRows.mockRejectedValueOnce(new Error('db down'));
    await expect(h.queryController.fetchBranchPnl(ACTOR, {}, r.res)).rejects.toThrow(BranchPnlQueryFailedException);
    expect(new BranchPnlQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('validates BranchPnlQueryDto enums via class-validator and trims string inputs', async () => {
    const validDto = plainToInstance(BranchPnlQueryDto, {
      period: ' Q4 ',
      status: ' PROFITABLE ',
      sortKey: ' netProfit ',
      sortDir: ' asc ',
      format: 'rag',
    });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidDto = plainToInstance(BranchPnlQueryDto, {
      period: 'INVALID_PERIOD',
      status: 'UNKNOWN',
      sortKey: 'password',
      sortDir: 'sideways',
      format: 'xml',
    });
    const errors = await validate(invalidDto);
    expect(errors.map((e) => e.property).sort()).toEqual(['format', 'period', 'sortDir', 'sortKey', 'status']);
  });
});
