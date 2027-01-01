// RESPONSIBILITY: Unit tests for ManagerSalesOverviewQueryService & QueryController (Gates 1, 3, 4, 8).
// FLOW: Jest -> exercises happy paths, FE §19 pending-payment total semantics, unauthenticated denial, invalid ranges, and DB error propagation.

import {
  SalesOverviewInvalidDateRangeException,
  SalesOverviewQueryFailedException,
  SalesOverviewUnauthenticatedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-exceptions/manager-sales-overview.exceptions';
import { createSalesOverviewTestHarness } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-tests/harness/sales-overview.harness';
import {
  SEED_ALL_MEMBERSHIPS,
  SEED_BRANCH_ID,
  SEED_GYM_ID,
  SEED_MANAGER_ACTOR,
  SEED_MEMBERSHIP_REPORT,
  SEED_OVERVIEW_DATA,
  SEED_PENDING_PAYMENTS,
  SEED_REQUEST_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-tests/harness/sales-overview.seed';

import type { ManagerSalesOverviewQueryController } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-controllers/manager-sales-overview-query.controller';
import type { ManagerSalesOverviewAnalyticsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-analytics.repository';
import type { ManagerSalesOverviewMembershipsRepository } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-repositories/manager-sales-overview-memberships.repository';
import type { ManagerSalesOverviewQueryService } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-services/manager-sales-overview-query.service';

interface BuiltSalesHarness {
  queryService: ManagerSalesOverviewQueryService;
  queryController: ManagerSalesOverviewQueryController;
  analyticsRepo: jest.Mocked<ManagerSalesOverviewAnalyticsRepository>;
  membershipsRepo: jest.Mocked<ManagerSalesOverviewMembershipsRepository>;
}

function buildHarness(): BuiltSalesHarness {
  const analyticsRepo = {
    findBusinessTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
    fetchMonthlyOverview: jest.fn().mockResolvedValue(SEED_OVERVIEW_DATA),
    fetchMembershipReport: jest.fn().mockResolvedValue(SEED_MEMBERSHIP_REPORT),
  } as unknown as jest.Mocked<ManagerSalesOverviewAnalyticsRepository>;
  const membershipsRepo = {
    fetchPendingPayments: jest.fn().mockResolvedValue(SEED_PENDING_PAYMENTS),
    fetchAllMemberships: jest.fn().mockResolvedValue(SEED_ALL_MEMBERSHIPS),
  } as unknown as jest.Mocked<ManagerSalesOverviewMembershipsRepository>;
  const tenantContext = {
    getGymId: jest.fn().mockReturnValue(SEED_GYM_ID),
    getBranchId: jest.fn().mockReturnValue(SEED_BRANCH_ID),
    getRequestId: jest.fn().mockReturnValue(SEED_REQUEST_ID),
  };
  return { ...createSalesOverviewTestHarness({ tenantContext, analyticsRepo, membershipsRepo }), analyticsRepo, membershipsRepo };
}

describe('ManagerSalesOverviewQueryService & Controller', () => {
  it('returns monthly overview scoped to caller gymId and branchId', async () => {
    const { queryController, analyticsRepo } = buildHarness();
    const res = await queryController.fetchOverview(SEED_MANAGER_ACTOR, {});
    expect(res.monthlyRevenue).toHaveLength(2);
    expect(analyticsRepo.fetchMonthlyOverview).toHaveBeenCalledWith(
      SEED_GYM_ID,
      SEED_BRANCH_ID,
      'Asia/Kolkata',
      expect.any(String),
      expect.any(String),
    );
  });

  it('preserves membership report pagination meta and full-range totals', async () => {
    const { queryController } = buildHarness();
    const res = await queryController.fetchMembershipReport(SEED_MANAGER_ACTOR, { page: 1, limit: 10 });
    expect(res.data.totals.refunds).toBe(100000);
    expect(res.meta.total).toBe(1);
    expect(res.meta.hasNextPage).toBe(false);
    expect(res.meta.hasPrevPage).toBe(false);
  });

  it('preserves FE §19 pending-payment total (monetary sum) separately from totalCount (row count)', async () => {
    const { queryController } = buildHarness();
    const res = await queryController.fetchPendingPayments(SEED_MANAGER_ACTOR, {});
    expect(res.data.total).toBe(200000);
    expect(res.data.totalCount).toBe(1);
    expect(res.meta.total).toBe(1);
  });

  it('normalizes membershipFilter on all-memberships and leaves date filter unset by default', async () => {
    const { queryController, membershipsRepo } = buildHarness();
    const res = await queryController.fetchAllMemberships(SEED_MANAGER_ACTOR, { membershipFilter: 'Expiring Soon' });
    expect(res.data.members[0]?.plan?.name).toBe('Annual Gold');
    expect(membershipsRepo.fetchAllMemberships).toHaveBeenCalledWith(
      SEED_GYM_ID,
      SEED_BRANCH_ID,
      'Asia/Kolkata',
      expect.any(String),
      'EXPIRING_SOON',
      '',
      1,
      10,
      undefined,
      undefined,
    );
  });

  it('passes tenant timezone to pending-payments queries for Rule 71 date boundaries', async () => {
    const { queryController, membershipsRepo } = buildHarness();
    await queryController.fetchPendingPayments(SEED_MANAGER_ACTOR, { search: 'amit', page: 2, limit: 5 });
    expect(membershipsRepo.fetchPendingPayments).toHaveBeenCalledWith(
      SEED_GYM_ID,
      SEED_BRANCH_ID,
      'Asia/Kolkata',
      expect.any(String),
      'amit',
      2,
      5,
    );
  });

  it('rejects unauthenticated requests, impossible civil dates, and inverted custom date ranges', async () => {
    const { queryController } = buildHarness();
    await expect(queryController.fetchOverview(undefined, {})).rejects.toThrow(SalesOverviewUnauthenticatedException);
    await expect(
      queryController.fetchMembershipReport(SEED_MANAGER_ACTOR, { range: 'custom', startDate: '2026-07-02', endDate: '2026-07-01' }),
    ).rejects.toThrow(SalesOverviewInvalidDateRangeException);
    await expect(
      queryController.fetchOverview(SEED_MANAGER_ACTOR, { range: 'custom', startDate: '2026-02-31', endDate: '2026-03-01' }),
    ).rejects.toThrow(SalesOverviewInvalidDateRangeException);
  });

  it('never swallows DB failures as zero revenue or empty arrays', async () => {
    const { queryService, analyticsRepo } = buildHarness();
    analyticsRepo.fetchMonthlyOverview.mockRejectedValueOnce(new Error('PG connection dropped'));
    await expect(queryService.getOverview({})).rejects.toThrow(SalesOverviewQueryFailedException);
  });
});
