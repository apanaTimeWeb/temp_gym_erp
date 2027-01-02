// RESPONSIBILITY: Canonical feature-owned static constants and business UI configuration for this Admin feature.
// DATA FLOW: feature hook/API/component → stable feature constants → requests, cache keys, and UI behavior (admin_branches/branches_directory/constants/AdminGymsBranchesDirectoryConstants.ts)

import type { AdminBranchStatus } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';
import type { AdminBranchesTimeRange } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTimeRangeTypes';
import type { DetailView } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryUiTypes';


export const BRANCH_TIME_RANGE_OPTIONS: ReadonlyArray<{ value: AdminBranchesTimeRange; labelKey: string }> = [
  { value: 'weekly', labelKey: 'branches.static.this_week' },
  { value: 'monthly', labelKey: 'branches.static.this_month' },
  { value: 'yearly', labelKey: 'branches.static.this_year' },
  { value: 'custom', labelKey: 'branches.static.custom_range' },
];

export const BRANCH_STATUS = { ACTIVE: 'active', INACTIVE: 'inactive' } as const;

export const BRANCH_STATUS_OPTIONS: ReadonlyArray<{ value: AdminBranchStatus | 'all'; labelKey: string }> = [
  { value: 'all', labelKey: 'branches.static.all_statuses' },
  { value: 'active', labelKey: 'branches.static.active' },
  { value: 'inactive', labelKey: 'branches.static.inactive' },
];

export const BRANCH_STATUS_LABEL_KEYS: Record<AdminBranchStatus, string> = { active: 'branches.static.active', inactive: 'branches.static.inactive' };

export const DEFAULT_BRANCH_CURRENCY_CODE = 'INR' as const;

export const BRANCH_STATUS_STYLES: Record<AdminBranchStatus, string> = {
  active: 'bg-success-bg text-success-text',
  inactive: 'bg-danger-bg text-danger-text',
};

export const BRANCH_PAYMENT_METHOD_STYLES: Readonly<Record<string, string>> = {
  UPI: 'bg-pay-upi-bg text-pay-upi-text',
  Cash: 'bg-pay-cash-bg text-pay-cash-text',
  Card: 'bg-pay-card-bg text-pay-card-text',
  Bank: 'bg-pay-bank-bg text-pay-bank-text',
};

export const BRANCH_DETAIL_TITLES: Record<DetailView, { labelKey: string }> = {
  revenue: { labelKey: 'branches.static.revenue_breakdown' },
  expenses: { labelKey: 'branches.static.expense_breakdown' },
  staff: { labelKey: 'branches.static.staff_list' },
  students: { labelKey: 'branches.static.students' },
};

export const ADMIN_BRANCH_STAFF_STATUS = {
  ACTIVE: 'active',
  ON_LEAVE: 'on-leave',
  INACTIVE: 'inactive',
} as const;

export const ADMIN_BRANCH_STAFF_STATUS_LABEL_KEYS: Record<keyof typeof ADMIN_BRANCH_STAFF_STATUS, string> = {
  ACTIVE: 'branches.static.active',
  ON_LEAVE: 'branches.static.on_leave',
  INACTIVE: 'branches.static.inactive',
};

export const ADMIN_BRANCH_STUDENT_STATUS = {
  ACTIVE: 'active',
  FROZEN: 'frozen',
  EXPIRED: 'expired',
  INACTIVE: 'inactive',
} as const;

export const ADMIN_BRANCH_STUDENT_STATUS_LABEL_KEYS: Record<keyof typeof ADMIN_BRANCH_STUDENT_STATUS, string> = {
  ACTIVE: 'branches.static.active',
  FROZEN: 'branches.static.frozen',
  EXPIRED: 'branches.static.expired',
  INACTIVE: 'branches.static.inactive',
};

export const DEFAULT_BRANCH_TIMEZONE = 'Asia/Kolkata' as const;

export const BRANCH_TIMEZONE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'UTC', label: 'UTC' },
];

export const BRANCH_CURRENCY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'AED', label: 'AED' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'SGD', label: 'SGD' },
];

export const BRANCH_FORM_LIMITS = {
  NAME_MAX: 120,
  CODE_MAX: 32,
  GST_MAX: 20,
  PHONE_MAX: 20,
  EMAIL_MAX: 254,
  ADDRESS_MAX: 300,
  CITY_MAX: 120,
  STATE_MAX: 120,
  CAPACITY_MAX: 100000,
  REASON_MAX: 300,
} as const;
