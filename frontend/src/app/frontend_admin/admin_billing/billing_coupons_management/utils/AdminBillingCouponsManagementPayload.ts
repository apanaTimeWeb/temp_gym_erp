// RESPONSIBILITY: Pure payload mappers between Coupon DTOs and RHF form values.
// DATA FLOW: Coupon / CouponFormValues → normalized form / API write payload.

import type { Coupon, CouponFormValues, CouponWritePayload } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';
import { adminCouponsMajorToMinor, adminCouponsMinorToMajor } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementCurrencyUnits';
import { parseAdminCouponUsageLimit } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementUsageLimit';

export function mapAdminCouponToFormValues(coupon: Coupon): CouponFormValues {
  return {
    code: coupon.code,
    description: coupon.description,
    type: coupon.type,
    value: String(coupon.type === 'flat' ? adminCouponsMinorToMajor(coupon.value) : coupon.value),
    minOrderAmount: String(adminCouponsMinorToMajor(coupon.minOrderAmount)),
    maxDiscount: String(adminCouponsMinorToMajor(coupon.maxDiscount)),
    usageLimit: String(coupon.usageLimit),
    assignedGyms: coupon.assignedGyms,
    validFrom: coupon.validFrom,
    validUntil: coupon.validUntil,
  };
}

export function buildAdminCouponWritePayload(data: CouponFormValues): CouponWritePayload {
  return {
    code: data.code.toUpperCase(),
    description: data.description,
    type: data.type,
    value: data.type === 'flat' ? adminCouponsMajorToMinor(Number(data.value)) : Number(data.value),
    minOrderAmount: adminCouponsMajorToMinor(Number(data.minOrderAmount)),
    maxDiscount: adminCouponsMajorToMinor(Number(data.maxDiscount)),
    usageLimit: parseAdminCouponUsageLimit(data.usageLimit),
    assignedGyms: data.assignedGyms,
    validFrom: data.validFrom,
    validUntil: data.validUntil,
  };
}
