// RESPONSIBILITY: Feature constants and style maps for the Coupons module.
// DATA FLOW: static configuration → feature components/hooks/tests (admin_coupons/coupons_management/constants/AdminBillingCouponsManagementConstants.ts)

import type { CouponFormValues } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';

export const COUPON_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  EXPIRED: 'expired',
} as const;

export const COUPON_TYPE = {
  PERCENTAGE: 'percentage',
  FLAT: 'flat',
} as const;

export const COUPON_STATUS_STYLES: Record<string, string> = {
  active: 'bg-success-bg text-success-text border border-border',
  inactive: 'bg-warning-bg text-warning-text border border-border',
  expired: 'bg-danger-bg text-danger-text border border-border',
};

export const COUPON_STATUS_LABEL_KEYS: Record<string, string> = {
  active: 'coupons.AdminCouponsCatalog.status.active',
  inactive: 'coupons.AdminCouponsCatalog.status.inactive',
  expired: 'coupons.AdminCouponsCatalog.status.expired',
};

export const COUPON_TABLE_HEADER_KEYS = [
  'coupons.AdminCouponsCatalog.table.code',
  'coupons.AdminCouponsCatalog.table.typeValue',
  'coupons.AdminCouponsCatalog.table.assignedGyms',
  'coupons.AdminCouponsCatalog.table.usage',
  'coupons.AdminCouponsCatalog.table.validUntil',
  'coupons.AdminCouponsCatalog.table.status',
  'coupons.AdminCouponsCatalog.table.actions',
] as const;

export const COUPON_TYPE_OPTIONS = [
  { value: 'percentage', labelKey: 'coupons.AdminCouponsCatalog.type.percentage' },
  { value: 'flat', labelKey: 'coupons.AdminCouponsCatalog.type.flat' },
] as const;

export const COUPON_STATUS_OPTIONS = [
  { value: 'all', labelKey: 'coupons.AdminCouponsCatalog.status.all' },
  { value: 'active', labelKey: 'coupons.AdminCouponsCatalog.status.active' },
  { value: 'inactive', labelKey: 'coupons.AdminCouponsCatalog.status.inactive' },
  { value: 'expired', labelKey: 'coupons.AdminCouponsCatalog.status.expired' },
] as const;

export const COUPON_ALL_GYMS_OPTION = {
  value: 'all',
  labelKey: 'coupons.AdminCouponsCatalog.gyms.all',
} as const;

export const COUPON_DATE_RANGE_OPTIONS = [
  { value: 'all_time', labelKey: 'coupons.admin_coupons_toolbar.remaining_allTime' },
  { value: 'today', labelKey: 'coupons.AdminAuditRepair.today' },
  { value: 'this_week', labelKey: 'coupons.admin_coupons_toolbar.remaining_thisWeek' },
  { value: 'this_month', labelKey: 'coupons.admin_coupons_toolbar.remaining_thisMonth' },
  { value: 'custom', labelKey: 'coupons.admin_coupons_toolbar.remaining_customRange' },
] as const;

export const EMPTY_COUPON_FORM: CouponFormValues = {
  code: '',
  description: '',
  type: 'percentage',
  value: '',
  minOrderAmount: '0',
  maxDiscount: '0',
  usageLimit: '',
  assignedGyms: ['all'],
  validFrom: '',
  validUntil: '',
};

export const COUPONS_ITEMS_PER_PAGE = 10;
