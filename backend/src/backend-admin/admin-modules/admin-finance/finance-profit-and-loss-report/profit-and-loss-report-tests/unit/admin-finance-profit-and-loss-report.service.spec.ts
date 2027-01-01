// RESPONSIBILITY: Unit tests for finance-profit-and-loss-report range validation, Rule 118 KPI rollups, cache, RAG, refs, and errors.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { RAG_RESPONSE_METADATA_KEY } from '@/core/decorators/rag-response.decorator';

import {
  computeProfitMargin,
  validatePnLDateRange,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-domain/admin-finance-profit-and-loss-report.domain';
import { PnLReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-dto/admin-finance-profit-and-loss-report.dto';
import { AdminFinanceProfitAndLossReportReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-repositories/admin-finance-profit-and-loss-report-read.repository';
import {
  PnLReportBranchNotFoundException,
  PnLReportInvalidRangeException,
  PnLReportQueryFailedException,
  PnLReportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-exceptions/admin-finance-profit-and-loss-report.exceptions';
import { createPnLReportHarness } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-tests/harness/finance-profit-and-loss-report.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_ID = '11111111-1111-4111-8111-111111111111';
const REQ_ID = '88888888-8888-4888-8888-888888888833';
const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999991',
  role: UserRole.ADMIN,
  deviceSessionId: '55555555-5555-4555-8555-555555555551',
  permVersion: 1,
};

describe('finance-profit-and-loss-report Service & Controller', () => {
  it('validates date ranges and clamps profit margins [-100,100]', () => {
    expect(validatePnLDateRange('2026-11-01', '2026-12-31')).toEqual({ fromMonth: '2026-11', toMonth: '2026-12' });
    expect(() => validatePnLDateRange('2026-12-31', '2026-12-01')).toThrow(PnLReportInvalidRangeException);
    expect(() => validatePnLDateRange('2025-01-01', '2026-12-31')).toThrow(PnLReportInvalidRangeException);
    expect(computeProfitMargin(0n, 100n)).toBe(-100);
    expect(computeProfitMargin(0n, 0n)).toBe(0);
    expect(computeProfitMargin(200n, 150n)).toBe(25);
  });

  it('computes Rule 118 P&L parity KPI rollups, caches response, serves local RAG markdown, and lists branch refs', async () => {
    const h = createPnLReportHarness(GYM_ID, REQ_ID);
    h.readRepo.fetchPnLRows.mockResolvedValue([
      {
        gymId: BR_ID,
        gymName: 'Downtown Main',
        currency: 'INR',
        grossRevenueMinor: '200000',
        refundsMinor: '20000',
        membershipRevenueMinor: '120000',
        storeRevenueMinor: '60000',
        staffCostMinor: '40000',
        operationalCostMinor: '50000',
      },
    ]);
    h.readRepo.listBranchReferences.mockResolvedValue([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);

    const res1 = await h.queryController.fetchPnLReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' });
    const typed = res1 as Exclude<typeof res1, string>;
    expect(typed.data.pnlSummary[0]?.revenueMinor).toBe('180000');
    expect(typed.data.pnlSummary[0]?.totalExpensesMinor).toBe('90000');
    expect(typed.data.pnlSummary[0]?.netProfitMinor).toBe('90000');
    expect(typed.data.pnlSummary[0]?.profitMargin).toBe(50);
    expect(typed.data.kpis).toMatchObject({
      currency: 'INR',
      totalRevenueMinor: '180000',
      totalExpensesMinor: '90000',
      netProfitMinor: '90000',
      totalPayrollMinor: '40000',
    });

    const rag = await h.queryController.fetchPnLReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', format: 'rag' });
    expect(h.readRepo.fetchPnLRows).toHaveBeenCalledTimes(1);
    const ragMapper = Reflect.getMetadata(RAG_RESPONSE_METADATA_KEY, h.queryController.fetchPnLReport) as ((v: unknown) => string) | undefined;
    expect(typeof ragMapper).toBe('function');
    expect(ragMapper?.(res1)).toContain('# Profit & Loss Report (INR)');
    expect(rag as string).toContain('# Profit & Loss Report (INR)');
    expect(rag as string).toContain('Net Profit (Minor): 90000');

    const refs = await h.queryController.listBranchReferences(ACTOR);
    expect(refs.data).toEqual([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);
  });

  it('rejects unauthenticated (401), foreign branch (404), and masks unexpected query errors (500)', async () => {
    const h = createPnLReportHarness(GYM_ID, REQ_ID);
    await expect(h.queryController.fetchPnLReport(undefined, { from: '2026-12-01', to: '2026-12-31' })).rejects.toThrow(PnLReportUnauthenticatedException);
    await expect(h.queryController.listBranchReferences(undefined)).rejects.toThrow(PnLReportUnauthenticatedException);

    h.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchPnLReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', branchId: BR_ID })).rejects.toThrow(PnLReportBranchNotFoundException);

    h.readRepo.fetchPnLRows.mockRejectedValueOnce(new Error('pg fail'));
    await expect(h.queryController.fetchPnLReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' })).rejects.toThrow(PnLReportQueryFailedException);
    expect(new PnLReportQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('validates PnLReportQueryDto and forbids unknown fields', async () => {
    const valid = plainToInstance(PnLReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: BR_ID,
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(PnLReportQueryDto, {
      from: '2026/12/01',
      to: 'invalid',
      branchId: 'bad-id',
      format: 'csv',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['from', 'to', 'branchId', 'format']));

    const extra = plainToInstance(PnLReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      gymId: GYM_ID,
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });

  it('excludes PENDING subscriptions from membership_revenue_minor in parity with branch-pnl (CMP-006)', async () => {
    const queries: string[] = [];
    const runner = {
      connect: jest.fn(async () => undefined),
      query: jest.fn(async (sql: string) => { queries.push(sql); return []; }),
      release: jest.fn(async () => undefined),
    };
    const repo = new AdminFinanceProfitAndLossReportReadRepository({
      getCurrentTenantDataSource: jest.fn(async () => ({ createQueryRunner: () => runner })),
    } as never);

    await repo.fetchPnLRows(GYM_ID, {
      from: '2026-12-01', to: '2026-12-31', fromMonth: '2026-12', toMonth: '2026-12', timezone: 'Asia/Kolkata',
    });
    const pnlSql = queries.find((q) => q.includes('membership_revenue_minor')) ?? '';
    expect(pnlSql).toContain(`ms."status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'EXPIRED'::"member_subs_status_enum")`);
    expect(pnlSql).not.toContain(`ms."status" <> 'CANCELLED'`);
  });
});
