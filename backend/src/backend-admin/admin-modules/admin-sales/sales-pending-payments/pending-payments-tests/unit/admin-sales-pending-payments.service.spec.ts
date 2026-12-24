// RESPONSIBILITY: Unit tests for AdminSalesPendingPaymentsQueryService (masking, OVERDUE/PENDING, cache, RAG, errors).
// FLOW: Jest -> buildSalesPendingHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  SalesPendingBranchNotFoundException,
  SalesPendingInvalidRangeException,
  SalesPendingQueryFailedException,
  SalesPendingUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-exceptions/admin-sales-pending-payments.exceptions';
import { buildSalesPendingHarness } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-tests/harness/sales-pending-payments.harness';

import type { SalesPendingHarness } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-tests/harness/sales-pending-payments.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSalesPendingPaymentsQueryService', () => {
  let harness: SalesPendingHarness;

  beforeEach(async () => {
    harness = await buildSalesPendingHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('masks PII, assigns OVERDUE vs PENDING from daysOverdue, and caches payload', async () => {
    harness.readRepo.fetchPendingPage.mockResolvedValueOnce({
      total: 2,
      rows: [
        {
          subscriptionId: '93000000-0000-4000-8000-000000000001',
          memberId: '66666666-6666-4666-8666-666666666661',
          memberName: 'Ravi Verma',
          memberEmail: 'ravi@test.local',
          memberPhone: '9876543210',
          memberGender: 'Male',
          memberPhoto: null,
          branchName: 'Andheri East',
          planId: '33333333-3333-4333-8333-333333333331',
          planName: 'Annual Pro',
          currencyCode: 'INR',
          joinDate: '2026-11-10',
          startDate: '2026-11-10',
          expiryDate: '2026-12-10',
          daysOverdue: 14,
          paidMinor: '0',
          dueMinor: '180000',
          createdAt: '2026-12-02T06:00:00.000Z',
        },
        {
          subscriptionId: '93000000-0000-4000-8000-000000000002',
          memberId: '66666666-6666-4666-8666-666666666662',
          memberName: 'Sana Khan',
          memberEmail: 'sana@test.local',
          memberPhone: '9876543211',
          memberGender: 'Female',
          memberPhoto: null,
          branchName: 'Bandra West',
          planId: '33333333-3333-4333-8333-333333333331',
          planName: 'Annual Pro',
          currencyCode: 'INR',
          joinDate: '2026-12-01',
          startDate: '2026-12-01',
          expiryDate: '2027-01-15',
          daysOverdue: 0,
          paidMinor: '20000',
          dueMinor: '30000',
          createdAt: '2026-12-05T06:00:00.000Z',
        },
      ],
    });

    const res = await harness.service.fetchPendingPayments({ branchId: 'all', page: 1, limit: 10 });
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      expect(res.data.members[0]?.status).toBe('OVERDUE');
      expect(res.data.members[0]?.email).toBe('r***@test.local');
      expect(res.data.members[0]?.phone).toBe('••••••3210');
      expect(res.data.members[0]?.plan).toBe('Annual Pro');
      expect(res.data.members[1]?.status).toBe('PENDING');
      expect(res.data.meta).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
    }
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached payload on HIT and renders PII-masked markdown for ?format=rag', async () => {
    harness.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: {
        success: true,
        message: 'Pending payments fetched successfully.',
        data: {
          members: [
            {
              id: '93000000-0000-4000-8000-000000000001',
              memberId: '66666666-6666-4666-8666-666666666661',
              name: 'Ravi Verma',
              email: 'r***@test.local',
              phone: '••••••3210',
              gender: 'MALE',
              branch: 'Andheri East',
              planId: '33333333-3333-4333-8333-333333333331',
              plan: 'Annual Pro',
              billingCycle: 'MONTHLY',
              currencyCode: 'INR',
              status: 'OVERDUE',
              joinDate: '2026-11-10',
              expiryDate: '2026-12-10',
              paidAmount: 0,
              paidAmountMinor: '0',
              pendingAmount: 180000,
              pendingAmountMinor: '180000',
              daysOverdue: 14,
              createdAt: '2026-12-02T06:00:00.000Z',
            },
          ],
          total: 1,
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        },
        requestId: 'old-req',
      },
    });
    const setHeader = jest.fn();
    const res = await harness.controller.fetchPendingPayments(
      ACTOR,
      { format: 'rag' },
      { setHeader } as unknown as Response,
    );

    expect(harness.readRepo.fetchPendingPage).not.toHaveBeenCalled();
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(res).toContain('# Sales Pending Payments (1 of 1, page 1/1)');
    expect(res).toContain('••••••3210');
  });

  it('rejects invalid custom range, foreign branch, DB errors, and unauthenticated actor', async () => {
    await expect(
      harness.service.fetchPendingPayments({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(SalesPendingInvalidRangeException);

    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchPendingPayments({ branchId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toBeInstanceOf(SalesPendingBranchNotFoundException);

    harness.readRepo.fetchPendingPage.mockRejectedValueOnce(new Error('db fail'));
    await expect(harness.service.fetchPendingPayments({})).rejects.toBeInstanceOf(SalesPendingQueryFailedException);

    await expect(
      harness.controller.fetchPendingPayments(undefined, {}, { setHeader: jest.fn() } as unknown as Response),
    ).rejects.toBeInstanceOf(SalesPendingUnauthenticatedException);
  });
});
