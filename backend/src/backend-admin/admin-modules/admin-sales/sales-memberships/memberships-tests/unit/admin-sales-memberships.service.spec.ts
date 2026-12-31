// RESPONSIBILITY: Unit tests for AdminSalesMembershipsQueryService (PII masking, effective expiry, cache, RAG, errors).
// FLOW: Jest -> buildSalesMembershipsHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  SalesMembershipsBranchNotFoundException,
  SalesMembershipsInvalidRangeException,
  SalesMembershipsQueryFailedException,
  SalesMembershipsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-exceptions/admin-sales-memberships.exceptions';
import { buildSalesMembershipsHarness } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-tests/harness/sales-memberships.harness';

import type { SalesMembershipsHarness } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-tests/harness/sales-memberships.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSalesMembershipsQueryService', () => {
  let harness: SalesMembershipsHarness;

  beforeEach(async () => {
    harness = await buildSalesMembershipsHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('masks email/phone, promotes date-expired ACTIVE rows to EXPIRED, and caches payload', async () => {
    harness.readRepo.fetchMembershipsPage.mockResolvedValueOnce({
      total: 1,
      rows: [
        {
          subscriptionId: '92000000-0000-4000-8000-000000000003',
          memberId: '66666666-6666-4666-8666-666666666663',
          memberName: 'Kabir Verma',
          memberEmail: 'kabir@test.local',
          memberPhone: '9876543212',
          memberGender: 'Male',
          memberPhoto: null,
          branchName: 'Bandra West',
          planId: '33333333-3333-4333-8333-333333333331',
          planName: 'Annual Pro',
          planTier: 'GOLD',
          currencyCode: 'INR',
          status: 'ACTIVE',
          joinDate: '2026-11-01',
          startDate: '2026-11-01',
          expiryDate: '2026-12-10',
          daysLeft: -14,
          paidMinor: '40000',
          dueMinor: '0',
          createdAt: '2026-12-06T06:00:00.000Z',
        },
      ],
    });

    const res = await harness.service.fetchAllMemberships({ branchId: 'all', page: 1, limit: 10 });
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      const m = res.data.members[0];
      expect(m?.email).toBe('k***@test.local');
      expect(m?.phone).toBe('••••••3212');
      expect(m?.status).toBe('EXPIRED');
      expect(m?.startDate).toBe('2026-11-01');
      expect(m?.gender).toBe('MALE');
      expect(m?.billingCycle).toBe('QUARTERLY');
      expect(res.data.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    }
    expect(harness.readRepo.existsBranch).not.toHaveBeenCalled();
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached payload on HIT and renders PII-masked markdown for ?format=rag', async () => {
    harness.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: {
        success: true,
        message: 'Sales memberships fetched successfully.',
        data: {
          members: [
            {
              id: '92000000-0000-4000-8000-000000000001',
              memberId: '66666666-6666-4666-8666-666666666661',
              name: 'Aarav Sharma',
              email: 'a***@test.local',
              phone: '••••••3210',
              gender: 'MALE',
              branch: 'Andheri East',
              planId: '33333333-3333-4333-8333-333333333331',
              plan: { id: '33333333-3333-4333-8333-333333333331', name: 'Annual Pro', tier: 'GOLD' },
              billingCycle: 'ANNUAL',
              currencyCode: 'INR',
              status: 'ACTIVE',
              joinDate: '2026-12-01',
              expiryDate: '2027-11-30',
              paidAmount: 120000,
              paidAmountMinor: '120000',
              pendingAmount: 0,
              pendingAmountMinor: '0',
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
    const res = await harness.controller.fetchAllMemberships(
      ACTOR,
      { format: 'rag' },
      { setHeader } as unknown as Response,
    );

    expect(harness.readRepo.fetchMembershipsPage).not.toHaveBeenCalled();
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(res).toContain('# Sales Memberships (1 of 1, page 1/1)');
    expect(res).toContain('••••••3210');
  });

  it('rejects invalid custom range, unknown branch, DB errors, and unauthenticated actor', async () => {
    await expect(
      harness.service.fetchAllMemberships({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' }),
    ).rejects.toBeInstanceOf(SalesMembershipsInvalidRangeException);

    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(
      harness.service.fetchAllMemberships({ branchId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toBeInstanceOf(SalesMembershipsBranchNotFoundException);

    harness.readRepo.fetchMembershipsPage.mockRejectedValueOnce(new Error('db fail'));
    await expect(harness.service.fetchAllMemberships({})).rejects.toBeInstanceOf(SalesMembershipsQueryFailedException);

    await expect(
      harness.controller.fetchAllMemberships(undefined, {}, { setHeader: jest.fn() } as unknown as Response),
    ).rejects.toBeInstanceOf(SalesMembershipsUnauthenticatedException);
  });
});
