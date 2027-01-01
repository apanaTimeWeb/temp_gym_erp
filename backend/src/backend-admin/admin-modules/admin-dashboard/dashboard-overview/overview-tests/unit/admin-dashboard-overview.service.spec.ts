// RESPONSIBILITY: Unit tests for dashboard-overview domain helpers, Rule 118 P&L parity, Redis caching, RAG mapper, and error paths.
// FLOW: Jest -> offline 3-slot harness -> asserts exact behavior with zero live DB/Redis/HTTP dependencies.

import { HttpStatus } from '@nestjs/common';

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  computeRatePercent,
  deriveTrendDirection,
  mapAlertSeverity,
  resolveDashboardWindow,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain';
import { DashboardStatsQueryDto } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-dto/admin-dashboard-overview.dto';
import {
  DashboardBranchNotFoundException,
  DashboardInvalidRangeException,
  DashboardQueryFailedException,
  DashboardUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-exceptions/admin-dashboard-overview.exceptions';
import { createDashboardOverviewHarness } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-tests/harness/dashboard-overview.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BR_ID = '11111111-1111-4111-8111-111111111111';
const REQ_ID = '88888888-8888-4888-8888-888888888829';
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

describe('dashboard-overview Service & Controller', () => {
  it('resolves preset/custom date windows cleanly and rejects invalid or >366d custom ranges', () => {
    const fixedNow = new Date('2026-12-24T12:00:00.000Z');
    const win = resolveDashboardWindow('this_month', 'Asia/Kolkata', undefined, undefined, fixedNow);
    expect(win.startDate).toBe('2026-12-01');
    expect(win.endDate).toBe('2026-12-31');
    expect(win.prevStartDate).toBe('2026-10-31');
    expect(win.prevEndDate).toBe('2026-11-30');

    expect(() => resolveDashboardWindow('custom', 'Asia/Kolkata', '2026-12-10', '2026-12-01', fixedNow)).toThrow(DashboardInvalidRangeException);
    expect(() => resolveDashboardWindow('custom', 'Asia/Kolkata', '2025-01-01', '2026-12-31', fixedNow)).toThrow(DashboardInvalidRangeException);
    expect(() => resolveDashboardWindow('custom', 'Asia/Kolkata', undefined, '2026-12-31', fixedNow)).toThrow(DashboardInvalidRangeException);

    expect(computeRatePercent(1, 0)).toBe(0);
    expect(computeRatePercent(3, 10)).toBe(30);
    expect(deriveTrendDirection(200n, 100n)).toBe('UP');
    expect(deriveTrendDirection(100n, 200n)).toBe('DOWN');
    expect(deriveTrendDirection(100n, 100n)).toBe('FLAT');
    expect(mapAlertSeverity('CRITICAL')).toBe('HIGH');
    expect(mapAlertSeverity('WARNING')).toBe('MEDIUM');
    expect(mapAlertSeverity('INFO')).toBe('LOW');
  });

  it('computes Rule 118 P&L parity, caches JSON response, and serves local Markdown RAG projection', async () => {
    const h = createDashboardOverviewHarness(GYM_ID, REQ_ID);
    h.countsRepo.fetchOperationalCounts.mockResolvedValue({
      totalMembers: 10,
      activeMembers: 8,
      expiredMembers: 1,
      pendingMembers: 1,
      newMembersInPeriod: 2,
      totalStaff: 4,
      activeStaff: 3,
      totalProducts: 12,
      lowStockCount: 2,
      totalInquiries: 6,
      newInquiries: 2,
      totalInquiriesOpen: 3,
      totalSubsInPeriod: 10,
      cancelledSubsInPeriod: 1,
      retainedSubsCount: 8,
      renewalsPending: 2,
    });
    h.financeRepo.fetchFinanceTotals.mockResolvedValue({
      currency: 'INR',
      hasMixedCurrencies: false,
      currencyTotals: [{ currency: 'INR', revenueMinor: '500000', transactionCount: 1 }],
      grossRevenueMinor: '500000',
      refundsMinor: '50000',
      expensesMinor: '100000',
      periodGrossRevenueMinor: '300000',
      periodRefundsMinor: '20000',
      periodExpensesMinor: '80000',
      pendingPaymentsMinor: '40000',
    });
    h.financeRepo.fetchMonthlyTrends.mockResolvedValue([
      { month: '2026-12', grossRevenueMinor: '300000', refundsMinor: '20000', expensesMinor: '80000', memberCount: 10 },
    ]);
    h.financeRepo.fetchBranchLeaderboard.mockResolvedValue([
      { id: BR_ID, name: 'Main Branch', currentNetMinor: '280000', previousNetMinor: '200000', activeMembers: 8 },
    ]);
    h.activityRepo.fetchActivityBundle.mockResolvedValue({
      membersByPlan: [{ plan: 'Annual Pro', count: 8 }],
      todayAttendance: 5,
      avgAttendance: 4,
      expiringThisWeek: 1,
      expiringMemberships: [{ id: 'm1', name: 'Aarav', branch: 'Main Branch', plan: 'Annual Pro', expiryDate: '2026-12-28', daysLeft: 4 }],
      attendanceTrend: [{ date: '2026-12-24', count: 5 }],
      systemAlerts: [{ id: 'a1', message: 'AC check due', severity: 'CRITICAL', date: '2026-12-24T00:00:00.000Z' }],
    });

    const r1 = makeRes();
    const jsonRes = await h.queryController.fetchDashboardStats(ACTOR, { range: 'this_month' }, r1.res);
    const typed = jsonRes as Exclude<typeof jsonRes, string>;
    expect(typed.data.currency).toBe('INR');
    expect(typed.data.totalRevenueMinor).toBe('450000');
    expect(typed.data.monthlyRevenueMinor).toBe('280000');
    expect(typed.data.totalExpensesMinor).toBe('80000');
    expect(typed.data.netProfitMinor).toBe('200000');
    expect(typed.data.arpmMinor).toBe('35000');
    expect(typed.data.cancellationRate).toBe(10);
    expect(typed.data.retentionRate).toBe(80);
    expect(typed.data.revenueTrend[0]?.profitMinor).toBe('200000');
    expect(typed.data.branchLeaderboard[0]?.trend).toBe('UP');
    expect(typed.data.systemAlerts[0]?.severity).toBe('HIGH');

    const r2 = makeRes();
    const ragRes = await h.queryController.fetchDashboardStats(ACTOR, { range: 'this_month', format: 'rag' }, r2.res);
    expect(h.countsRepo.fetchOperationalCounts).toHaveBeenCalledTimes(1);
    expect(r2.headers['Content-Type']).toBe('text/markdown; charset=utf-8');
    expect(ragRes as string).toContain('# Admin Dashboard Overview (INR)');
    expect(ragRes as string).toContain('Net Profit (Minor): 200000');
  });

  it('rejects unauthenticated (401), missing branchId (404), and masks unexpected query errors (500)', async () => {
    const h = createDashboardOverviewHarness(GYM_ID, REQ_ID);
    const r = makeRes();
    await expect(h.queryController.fetchDashboardStats(undefined, { range: 'this_month' }, r.res)).rejects.toThrow(DashboardUnauthenticatedException);

    h.countsRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchDashboardStats(ACTOR, { range: 'this_month', branchId: BR_ID }, r.res)).rejects.toThrow(DashboardBranchNotFoundException);

    h.countsRepo.fetchOperationalCounts.mockRejectedValueOnce(new Error('pg fail'));
    await expect(h.queryController.fetchDashboardStats(ACTOR, { range: 'this_month' }, r.res)).rejects.toThrow(DashboardQueryFailedException);
    expect(new DashboardQueryFailedException().getStatus()).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('rejects invalid range, non-UUID branchId, and malformed date strings via class-validator', async () => {
    const dto = plainToInstance(DashboardStatsQueryDto, {
      range: 'invalid_range',
      branchId: 'b1',
      startDate: '2026/12/01',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'range' && Boolean(e.constraints?.isIn))).toBe(true);
    expect(errors.some((e) => e.property === 'branchId' && Boolean(e.constraints?.isUuid))).toBe(true);
    expect(errors.some((e) => e.property === 'startDate' && Boolean(e.constraints?.matches))).toBe(true);
  });
});
