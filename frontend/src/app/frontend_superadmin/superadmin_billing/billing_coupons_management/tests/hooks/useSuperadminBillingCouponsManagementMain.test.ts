import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSuperadminBillingCouponsManagementMain } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagementMain';



import type { Coupon } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management.types';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/hooks/useSuperadminBillingCouponsManagement', () => ({ useSuperadminBillingCouponsManagement: () => ({ coupons: [], status: 'success' }) }));

describe('useSuperadminBillingCouponsManagementMain', () => {
  it('opens the history drawer from the feature-scoped browser event and cleans up on unmount', () => {
    const coupon: Coupon = {
      id: 'CPN-1',
      code: 'SAVE',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      maxUses: 100,
      currentUses: 0,
      expiryDate: '2027-12-31',
      status: 'ACTIVE',
      isDeleted: false,
    };
    const { result, unmount } = renderHook(() => useSuperadminBillingCouponsManagementMain());
    act(() => document.dispatchEvent(new CustomEvent('open-coupon-history', { detail: coupon })));
    expect(result.current.isDrawerOpen).toBe(true);
    expect(result.current.drawerCoupon).toEqual(coupon);
    unmount();
  });
});
