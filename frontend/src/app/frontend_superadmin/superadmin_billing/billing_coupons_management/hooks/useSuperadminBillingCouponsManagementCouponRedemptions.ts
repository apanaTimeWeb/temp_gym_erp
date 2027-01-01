'use client';
// DATA FLOW: Inputs enter useSuperadminBillingCouponsManagementCouponRedemptions, flow through its feature-owned state/API dependencies, and return typed UI state/actions to the owning Superadmin feature.
// RESPONSIBILITY: Loads the redemption history for one coupon through the Coupons API/query boundary.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { couponsApi } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.api';
import { SUPERADMIN_BILLING_COUPONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.query_keys';
import { createSuperadminBillingCouponsFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementFormApiErrors';

export function useSuperadminBillingCouponsManagementCouponRedemptions(couponId: string | null) {
  const { user } = usePermissions();
  const scope = useMemo(() => ({ tenantId: user?.tenantId, userId: user?.id }), [user?.tenantId, user?.id]);
  return useQuery({
    queryKey: SUPERADMIN_BILLING_COUPONS_QUERY_KEYS.scopedRedemptions(scope, couponId),
    queryFn: async () => {
      const response = await couponsApi.fetchRedemptions(couponId as string);
      if (!response.success) throw createSuperadminBillingCouponsFormApiError(response, 'Failed to load coupon redemptions');
      return response;
    },
    enabled: Boolean(couponId),
  });
}
