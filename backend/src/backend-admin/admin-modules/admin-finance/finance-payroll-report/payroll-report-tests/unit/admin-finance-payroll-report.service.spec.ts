// RESPONSIBILITY: Unit tests for finance-payroll-report range guards, caching, RAG mapper, branch refs, and error paths.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import { validatePayrollDateRange } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-domain/admin-finance-payroll-report.domain';
import { PayrollReportQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-dto/admin-finance-payroll-report.dto';
import {
  PayrollReportBranchNotFoundException,
  PayrollReportInvalidRangeException,
  PayrollReportQueryFailedException,
  PayrollReportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-exceptions/admin-finance-payroll-report.exceptions';
import { createPayrollReportHarness } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-tests/harness/finance-payroll-report.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_ID = '11111111-1111-4111-8111-111111111111';
const REQ_ID = '88888888-8888-4888-8888-888888888831';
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

describe('finance-payroll-report Service & Controller', () => {
  it('validates date ranges and rejects inverted or >366 day spans', () => {
    expect(validatePayrollDateRange('2026-10-01', '2026-12-31')).toEqual({ fromMonth: '2026-10', toMonth: '2026-12' });
    expect(() => validatePayrollDateRange('2026-12-31', '2026-12-01')).toThrow(PayrollReportInvalidRangeException);
    expect(() => validatePayrollDateRange('2025-01-01', '2026-12-31')).toThrow(PayrollReportInvalidRangeException);
    expect(() => validatePayrollDateRange('2026-02-30', '2026-03-01')).toThrow(PayrollReportInvalidRangeException);
  });

  it('serves payroll report JSON with Redis cache, minor units, RAG markdown, and branch references', async () => {
    const h = createPayrollReportHarness(GYM_ID, REQ_ID);
    h.readRepo.fetchPayrollSummary.mockResolvedValue([
      {
        gymId: BR_ID,
        gymName: 'Downtown Main',
        currency: 'INR',
        totalStaff: 5,
        totalPayrollMinor: '250000',
        paidMinor: '200000',
        pendingMinor: '50000',
        advancesMinor: '30000',
      },
    ]);
    h.readRepo.listBranchReferences.mockResolvedValue([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);

    const r1 = makeRes();
    const json = await h.queryController.fetchPayrollReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' }, r1.res);
    const typed = json as Exclude<typeof json, string>;
    expect(typed.data.payrollSummary[0]?.totalPayrollMinor).toBe('250000');
    expect(typed.data.payrollSummary[0]?.advancesMinor).toBe('30000');
    expect(typed.data.payrollSummary[0]?.currency).toBe('INR');

    const r2 = makeRes();
    const rag = await h.queryController.fetchPayrollReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', format: 'rag' }, r2.res);
    expect(h.readRepo.fetchPayrollSummary).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(rag as string).toContain('# Payroll Summary Report');
    expect(rag as string).toContain('Downtown Main: staff=5, totalPayrollMinor=250000 INR');

    const refs = await h.queryController.listBranchReferences(ACTOR);
    expect(refs.data).toEqual([{ id: BR_ID, name: 'Downtown Main', code: 'B1' }]);
  });

  it('rejects unauthenticated (401), foreign branch (404), and masks unexpected query errors (500)', async () => {
    const h = createPayrollReportHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchPayrollReport(undefined, { from: '2026-12-01', to: '2026-12-31' }, r.res)).rejects.toThrow(PayrollReportUnauthenticatedException);
    await expect(h.queryController.listBranchReferences(undefined)).rejects.toThrow(PayrollReportUnauthenticatedException);

    h.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchPayrollReport(ACTOR, { from: '2026-12-01', to: '2026-12-31', branchId: BR_ID }, r.res)).rejects.toThrow(PayrollReportBranchNotFoundException);

    h.readRepo.fetchPayrollSummary.mockRejectedValueOnce(new Error('pg error'));
    await expect(h.queryController.fetchPayrollReport(ACTOR, { from: '2026-12-01', to: '2026-12-31' }, r.res)).rejects.toThrow(PayrollReportQueryFailedException);
    expect(new PayrollReportQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('validates PayrollReportQueryDto and rejects invalid dates, non-UUID branchId, and unknown fields', async () => {
    const valid = plainToInstance(PayrollReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      branchId: BR_ID,
      format: 'rag',
    });
    expect(await validate(valid, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);

    const invalid = plainToInstance(PayrollReportQueryDto, {
      from: '2026/12/01',
      to: 'bad',
      branchId: 'not-a-uuid',
      format: 'xml',
    });
    const errors = await validate(invalid);
    expect(errors.map((e) => e.property)).toEqual(expect.arrayContaining(['from', 'to', 'branchId', 'format']));

    const extra = plainToInstance(PayrollReportQueryDto, {
      from: '2026-12-01',
      to: '2026-12-31',
      gymId: GYM_ID,
    });
    expect((await validate(extra, { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
  });
});
