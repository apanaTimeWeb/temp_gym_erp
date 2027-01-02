// RESPONSIBILITY: Unit tests covering Rule 118 math, per-method isolation, caching, RAG, auth, validation, and safe error handling.
// FLOW: Jest -> FinanceSummaryHarness -> QueryController & QueryService.

import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { FinanceSummaryQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-dto/admin-finance-summary.dto';
import { buildFinanceSummaryHarness } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-tests/harness/finance-summary.harness';

import type { FinanceSummaryHarness } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-tests/harness/finance-summary.harness';
import type { FinanceSummaryResult } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '22222222-2222-4222-8222-222222222222',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

describe('AdminFinanceSummaryQueryService & Controller', () => {
  let harness: FinanceSummaryHarness;

  beforeEach(async () => {
    harness = await buildFinanceSummaryHarness();
    harness.readRepo.fetchHeadlineTotals.mockResolvedValue({
      currency: 'INR',
      hasMixedCurrencies: false,
      currencyTotals: [{ currency: 'INR', revenueMinor: '200000', transactionCount: 6 }],
      totalGrossRevenueMinor: '200000',
      totalRefundsMinor: '20000',
      periodGrossRevenueMinor: '200000',
      periodRefundsMinor: '20000',
      pendingAmountMinor: '25000',
      totalPayments: 6,
      totalApprovedExpensesMinor: '50000',
      totalPaidPayrollMinor: '30000',
      periodApprovedExpensesMinor: '50000',
      periodPaidPayrollMinor: '30000',
    });
    harness.breakdownRepo.fetchRevenueByMethod.mockResolvedValue([
      { method: 'UPI', amountMinor: '100000', count: 1 },
      { method: 'CASH', amountMinor: '50000', count: 1 },
      { method: 'CARD', amountMinor: '20000', count: 1 },
      { method: 'BANK_TRANSFER', amountMinor: '15000', count: 1 },
      { method: 'CHEQUE', amountMinor: '10000', count: 1 },
      { method: 'ONLINE_GATEWAY', amountMinor: '5000', count: 1 },
    ]);
    harness.breakdownRepo.fetchTimeSeries.mockResolvedValue([
      { month: '2026-12', grossRevenueMinor: '200000', refundsMinor: '20000' },
    ]);
  });

  it('computes Rule 118 summary without lumping CHEQUE/ONLINE_GATEWAY and caches hit', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    const result = (await harness.controller.fetchSummary(
      ACTOR,
      { branchId: 'all', range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' },
      res,
    )) as FinanceSummaryResult;

    expect(result.success).toBe(true);
    expect(result.data.totalRevenueMinor).toBe('180000');
    expect(result.data.totalExpensesMinor).toBe('80000');
    expect(result.data.netProfitMinor).toBe('100000');
    expect(result.data.periodNetProfitMinor).toBe('100000');
    expect(result.data.revenueByMethod).toEqual({ UPI: 100000, Cash: 50000, Card: 20000, NetBanking: 15000 });
    expect(result.data.otherMethodsMinor).toBe('15000');
    expect(result.data.revenueByMethodBreakdown).toHaveLength(6);
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();

    harness.redisCache.get
      .mockResolvedValueOnce({ status: 'MISS', value: null })
      .mockResolvedValueOnce({ status: 'HIT', value: result });
    await harness.service.fetchSummary({ branchId: 'all', range: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' });
    expect(harness.readRepo.fetchHeadlineTotals).toHaveBeenCalledTimes(1);
  });

  it('supports ?format=rag Markdown projection with text/markdown content type', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    const md = (await harness.controller.fetchSummary(ACTOR, { range: 'monthly', format: 'rag' }, res)) as string;
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(md).toContain('# Finance Summary (INR, monthly: all-time)');
    expect(md).toContain('Other Methods Minor (CHEQUE + ONLINE_GATEWAY): 15000');
  });

  it('rejects unauthenticated caller with 401', async () => {
    const res = { setHeader: jest.fn() } as unknown as Response;
    await expect(harness.controller.fetchSummary(undefined, {}, res)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects invalid or >366d custom date range with 400', async () => {
    await expect(
      harness.service.fetchSummary({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      harness.service.fetchSummary({ range: 'custom', startDate: '2025-01-01', endDate: '2026-12-31' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(harness.service.fetchSummary({ range: 'custom' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns 404 when branchId does not belong to tenant gym', async () => {
    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchSummary({ branchId: '33333333-3333-4333-8333-333333333333', range: 'this_month' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps unexpected DB errors to safe 500 without leaking SQL details', async () => {
    harness.readRepo.fetchHeadlineTotals.mockRejectedValueOnce(new Error('secret SQL syntax error'));
    await expect(harness.service.fetchSummary({ range: 'this_month' })).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('validates FinanceSummaryQueryDto and rejects unknown fields', async () => {
    const validAll = plainToInstance(FinanceSummaryQueryDto, { branchId: 'all', range: 'this_month', format: 'rag' });
    expect(await validate(validAll, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const validUuid = plainToInstance(FinanceSummaryQueryDto, {
      branchId: '33333333-3333-4333-8333-333333333333',
      range: 'custom',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    expect(await validate(validUuid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(FinanceSummaryQueryDto, {
      branchId: 'not-a-uuid',
      range: 'bad_range',
      startDate: '01-12-2026',
      format: 'csv',
    });
    expect((await validate(invalid)).map((e) => e.property)).toEqual(
      expect.arrayContaining(['branchId', 'range', 'startDate', 'format']),
    );

    const extra = plainToInstance(FinanceSummaryQueryDto, { branchId: 'all', gymId: 'override' });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
