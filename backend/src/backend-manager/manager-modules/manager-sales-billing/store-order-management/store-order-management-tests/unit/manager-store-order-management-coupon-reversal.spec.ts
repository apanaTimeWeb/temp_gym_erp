// RESPONSIBILITY: Regression tests for store-order coupon reversal, double-reversal guard, walk-in decrement, and fail-loud ledger account init.
// FLOW: Jest --runInBand -> verifies cancel/return restores coupon usage safely without negative used_count or duplicate reversal.

import { InternalServerErrorException } from '@nestjs/common';

import {
  ensureStoreOrderLedgerAccount,
  parseAppliedCouponNote,
  reverseAppliedStoreCoupon,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-services/manager-store-order-management-ledger.utils';

import type { EntityManager } from 'typeorm';

const GYM_ID = '11111111-1111-4111-8111-111111111111';
const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const COUPON_ID = '33333333-3333-4333-8333-333333333333';

describe('manager-store-order-management-ledger.utils regressions', () => {
  it('parses POS COUPON tag from notes cleanly and ignores notes without coupon', () => {
    expect(parseAppliedCouponNote('Walk-in buyer')).toBeNull();
    expect(parseAppliedCouponNote('Note | COUPON:WELCOME10(-5000)')).toEqual({
      code: 'WELCOME10',
      discountMinor: 5000,
    });
  });

  it('skips coupon queries when order has no coupon note', async () => {
    const query = jest.fn();
    const res = await reverseAppliedStoreCoupon({ query } as unknown as EntityManager, {
      gymId: GYM_ID,
      memberId: MEMBER_ID,
      notes: 'Regular sale',
    });
    expect(res).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  it('marks member redemption reversed_at and decrements coupons.used_count once', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: COUPON_ID }])
      .mockResolvedValueOnce([{ id: 'red-1' }])
      .mockResolvedValueOnce([]);
    const res = await reverseAppliedStoreCoupon({ query } as unknown as EntityManager, {
      gymId: GYM_ID,
      memberId: MEMBER_ID,
      notes: 'COUPON:SAVE10(-2500)',
    });
    expect(res).toBe('SAVE10');
    expect(query).toHaveBeenCalledTimes(3);
    expect(String(query.mock.calls[1][0])).toContain('"reversed_at" = now()');
    expect(String(query.mock.calls[2][0])).toContain('GREATEST("used_count" - 1, 0)');
  });

  it('does not double-decrement used_count when member redemption was already reversed', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: COUPON_ID }])
      .mockResolvedValueOnce([]);
    const res = await reverseAppliedStoreCoupon({ query } as unknown as EntityManager, {
      gymId: GYM_ID,
      memberId: MEMBER_ID,
      notes: 'COUPON:SAVE10(-2500)',
    });
    expect(res).toBeNull();
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('decrements used_count safely for walk-in orders (memberId null)', async () => {
    const query = jest
      .fn()
      .mockResolvedValueOnce([{ id: COUPON_ID }])
      .mockResolvedValueOnce([]);
    const res = await reverseAppliedStoreCoupon({ query } as unknown as EntityManager, {
      gymId: GYM_ID,
      memberId: null,
      notes: 'COUPON:WALKIN5(-1000)',
    });
    expect(res).toBe('WALKIN5');
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('throws 500 InternalServerErrorException when ledger account cannot be resolved', async () => {
    const query = jest.fn().mockResolvedValue([]);
    await expect(
      ensureStoreOrderLedgerAccount({ query } as unknown as EntityManager, GYM_ID, 'ASSET_CASH', 'Cash', 'ASSET'),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
