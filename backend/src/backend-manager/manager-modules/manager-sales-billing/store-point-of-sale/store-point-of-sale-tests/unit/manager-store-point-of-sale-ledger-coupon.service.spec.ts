// RESPONSIBILITY: Regression specs for ManagerStorePointOfSaleLedgerCouponService fail-loud account init, atomic coupon cap, and subtotal validation.
// FLOW: Jest --runInBand -> verifies zero empty-string ledger account fallback and atomic coupon max_uses enforcement.

import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

import { ManagerStorePointOfSaleLedgerCouponService } from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-services/manager-store-point-of-sale-ledger-coupon.service';

import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import type { EntityManager } from 'typeorm';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ORDER_ID = '33333333-3333-4333-8333-333333333333';

function makeService(manager: { query: jest.Mock }): ManagerStorePointOfSaleLedgerCouponService {
  const tenantContext = {
    getGymId: jest.fn().mockReturnValue(GYM_ID),
    getBranchId: jest.fn().mockReturnValue(BRANCH_ID),
  } as unknown as TenantContextService;
  const tenantDbManager = {
    getCurrentTenantDataSource: jest.fn().mockResolvedValue({ manager }),
  } as unknown as TenantDataSourceManagerService;
  return new ManagerStorePointOfSaleLedgerCouponService(tenantContext, tenantDbManager);
}

describe('ManagerStorePointOfSaleLedgerCouponService regressions', () => {
  it('throws 500 FINANCE_LEDGER.ACCOUNT.INIT_FAILED instead of returning empty string account ID', async () => {
    const query = jest.fn().mockResolvedValue([]);
    const svc = makeService({ query });

    await expect(
      svc.postBalancedPosSaleLedger({ query } as unknown as EntityManager, {
        gymId: GYM_ID,
        branchId: BRANCH_ID,
        orderId: ORDER_ID,
        memberId: null,
        method: 'CASH',
        taxableMinor: 10000,
        gstMinor: 1800,
        totalMinor: 11800,
        currency: 'INR',
        narration: 'POS Sale',
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });

  it('rejects negative or non-integer subtotal during coupon validation', async () => {
    const query = jest.fn();
    const svc = makeService({ query });
    await expect(svc.validateCoupon('SAVE10', -100)).rejects.toThrow(BadRequestException);
    await expect(svc.validateCoupon('SAVE10', 100.5)).rejects.toThrow(BadRequestException);
    expect(query).not.toHaveBeenCalled();
  });

  it('fails closed when atomic coupon max_uses UPDATE affects zero rows', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([
        {
          id: '44444444-4444-4444-8444-444444444444',
          code: 'SAVE10',
          discount_type: 'PERCENT',
          discount_value_minor: 0,
          discount_percent: 10,
          min_order_amount_minor: 0,
          max_discount_minor: 0,
          currency: 'INR',
          assigned_branch_ids: ['all'],
          valid_from_date: '2026-01-01',
          valid_until_date: '2028-12-31',
          max_uses: 5,
          used_count: 4,
          status: 'ACTIVE',
        },
      ])
      .mockResolvedValueOnce([{ today: '2027-01-02' }])
      .mockResolvedValueOnce([]); // concurrent winner exhausted max_uses
    const svc = makeService({ query });

    await expect(
      svc.redeemCouponLocked({ query } as unknown as EntityManager, {
        gymId: GYM_ID,
        branchId: BRANCH_ID,
        code: 'SAVE10',
        subtotalMinor: 10000,
        memberId: null,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
