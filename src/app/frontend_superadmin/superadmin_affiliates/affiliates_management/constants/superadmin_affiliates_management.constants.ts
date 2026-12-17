/**
 * @description Canonical static constants for the superadmin_affiliates_management sub-module.
 */
export const SUPERADMIN_AFFILIATE_STATUS_CODES = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export const SUPERADMIN_AFFILIATE_ALL_FILTER = 'ALL' as const;

export const SUPERADMIN_AFFILIATE_PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;

export const SUPERADMIN_AFFILIATE_MODAL_FIELDS = [
  'name',
  'email',
  'referralCode',
  'commissionRate',
  'payoutDetails',
] as const;
