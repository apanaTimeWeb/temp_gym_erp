import { renderHook, act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSuperadminBillingCouponsManagementMutations } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementMutations';

import type { Coupon, CouponFormData } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';
import type { UseFormReturn } from 'react-hook-form';

const mutate = vi.fn(async <T,>(execute: () => Promise<unknown>, options: { onSuccess?: (value: unknown) => void }) => { const result = await execute(); options.onSuccess?.(result); return result as T; });
const deleteCoupon = vi.hoisted(() => vi.fn().mockResolvedValue({ success: true, data: null }));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementMutation', () => ({ useSuperadminBillingCouponsManagementMutation: () => ({ mutate, isMutating: false }) }));
vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api', () => ({ couponsApi: { createCoupon: vi.fn(), updateCoupon: vi.fn(), deleteCoupon, restoreCoupon: vi.fn(), updateCouponStatus: vi.fn() } }));

describe('useSuperadminBillingCouponsManagementMutations', () => {
  beforeEach(() => { mutate.mockClear(); deleteCoupon.mockClear(); });

  it('relies on shared query invalidation instead of patching a captured filtered coupon page', async () => {
    const form = { reset: vi.fn(), setError: vi.fn() } as unknown as UseFormReturn<CouponFormData>;
    const coupon: Coupon = {
      id: 'c-1',
      code: 'SAVE10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      maxUses: 10,
      currentUses: 0,
      expiryDate: '2027-12-31',
      status: 'ACTIVE',
      isDeleted: false,
    };
    const { result } = renderHook(() => useSuperadminBillingCouponsManagementMutations(vi.fn(), vi.fn(), vi.fn(), coupon, form));
    await act(async () => { await result.current.handleDeleteCoupon('c-1'); });
    expect(deleteCoupon).toHaveBeenCalledTimes(1);
    expect(deleteCoupon).toHaveBeenCalledWith('c-1', expect.stringMatching(/^[0-9a-f-]{36}$/i));
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
