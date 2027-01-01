// RESPONSIBILITY: Unit tests for AdminSalesMembershipReportQueryService (BigInt totals, cache, RAG, errors).
// FLOW: Jest -> buildSalesMemReportHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  SalesMemReportBranchNotFoundException,
  SalesMemReportInvalidRangeException,
  SalesMemReportQueryFailedException,
  SalesMemReportUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-exceptions/admin-sales-membership-report.exceptions';
import { buildSalesMemReportHarness } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-tests/harness/sales-membership-report.harness';

import type { SalesMemReportHarness } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-tests/harness/sales-membership-report.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSalesMembershipReportQueryService', () => {
  let harness: SalesMemReportHarness;

  beforeEach(async () => {
    harness = await buildSalesMemReportHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('aggregates BigInt plan rows + authoritative refund totals and caches payload', async () => {
    harness.readRepo.fetchPlanRows.mockResolvedValueOnce([
      {
        planId: '33333333-3333-4333-8333-333333333331',
        planName: 'Gold Annual',
        currencyCode: 'INR',
        totalMembers: 4,
        activeMembers: 3,
        receivableMinor: '200000',
        receivedMinor: '150000',
        remainingMinor: '50000',
        renewalCount: 1,
        refundMinor: '20000',
        referralSource: 'INSTAGRAM',
        couponCode: 'GOLD10',
      },
    ]);
    harness.readRepo.fetchRefundTotals.mockResolvedValueOnce({
      refundsMinor: '20000',
      unattributedRefundsMinor: '0',
      currencyCode: 'INR',
    });

    const res = await harness.service.fetchMembershipReport({ branchId: 'all', range: 'this_month', search: 'Gold' });
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.data.report[0]?.refund).toBe(20000);
      expect(res.data.report[0]?.refundMinor).toBe('20000');
      expect(res.data.report[0]?.refundAttributed).toBe(true);
      expect(res.data.totals.refunds).toBe(20000);
      expect(res.data.totals.unattributedRefundsMinor).toBe('0');
      expect(res.data.totals.revenue).toBe(130000);
      expect(res.data.totals.revenueMinor).toBe('130000');
      expect(res.data.totals.refundAttributedByPlan).toBe(true);
      expect(res.requestId).toBe('req-smr-1');
    }
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached payload on HIT and renders markdown for ?format=rag', async () => {
    harness.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: {
        success: true,
        message: 'Membership report fetched successfully.',
        data: {
          report: [
            {
              id: 1,
              planId: '33333333-3333-4333-8333-333333333331',
              name: 'Gold Annual',
              plan: 'Gold Annual',
              currencyCode: 'INR',
              totalMembers: 2,
              activeMembers: 2,
              revenue: 150000,
              revenueMinor: '150000',
              receivable: 200000,
              receivableMinor: '200000',
              received: 150000,
              receivedMinor: '150000',
              remaining: 50000,
              remainingMinor: '50000',
              refund: 0,
              refundMinor: '0',
              refundAttributed: false,
              renewalCount: 1,
            },
          ],
          totals: {
            currencyCode: 'INR',
            activeCount: 2,
            revenue: 130000,
            revenueMinor: '130000',
            totalReceivable: 200000,
            totalReceivableMinor: '200000',
            totalReceived: 150000,
            totalReceivedMinor: '150000',
            remaining: 50000,
            remainingMinor: '50000',
            refunds: 20000,
            refundsMinor: '20000',
            unattributedRefundsMinor: '20000',
            refundAttributedByPlan: false,
          },
        },
        requestId: 'old-req',
      },
    });
    const setHeader = jest.fn();
    const res = await harness.controller.fetchMembershipReport(
      ACTOR,
      { format: 'rag' },
      { setHeader } as unknown as Response,
    );

    expect(harness.readRepo.fetchPlanRows).not.toHaveBeenCalled();
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(res).toContain('# Sales Membership Report (1 plans, INR)');
    expect(res).toContain('netRevenue=130000');
  });

  it('rejects invalid custom date ranges and spans > 366 days', async () => {
    await expect(
      harness.service.fetchMembershipReport({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(SalesMemReportInvalidRangeException);

    await expect(
      harness.service.fetchMembershipReport({ range: 'custom', startDate: '2025-01-01', endDate: '2026-12-31' }),
    ).rejects.toBeInstanceOf(SalesMemReportInvalidRangeException);
  });

  it('throws SalesMemReportBranchNotFoundException for unknown/foreign branchId', async () => {
    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchMembershipReport({ branchId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toBeInstanceOf(SalesMemReportBranchNotFoundException);
  });

  it('wraps unexpected repository errors and rejects unauthenticated actors', async () => {
    harness.readRepo.fetchPlanRows.mockRejectedValueOnce(new Error('db fail'));
    await expect(harness.service.fetchMembershipReport({})).rejects.toBeInstanceOf(SalesMemReportQueryFailedException);

    await expect(
      harness.controller.fetchMembershipReport(undefined, {}, { setHeader: jest.fn() } as unknown as Response),
    ).rejects.toBeInstanceOf(SalesMemReportUnauthenticatedException);
  });
});
