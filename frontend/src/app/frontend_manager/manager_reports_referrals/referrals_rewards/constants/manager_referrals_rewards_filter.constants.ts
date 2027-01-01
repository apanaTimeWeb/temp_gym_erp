/**
 * @description Provides the ManagerReferralsRewardsFilterConstants implementation for the referrals module.
 * @dependencies Only local module configuration and approved framework primitives.
 * @edge-case Preserves loading, empty, error, disabled, retry, and cancellation behavior defined by the owning module contract; does not introduce cross-feature business ownership.
 */
export const MANAGER_REFERRAL_ALL_STATUS_FILTER = 'ALL' as const;
export const REFERRAL_STATUS_VALUES = ['PENDING', 'JOINED', 'REJECTED'] as const;
export const REFERRAL_REWARD_TYPE_VALUES = ['CASH', 'DISCOUNT', 'CREDIT'] as const;

export const MANAGER_REFERRAL_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All Statuses', labelKey: 'COPY_ALL_STATUSES' },
  { value: 'PENDING', label: 'Pending Join', labelKey: 'COPY_PENDING_JOIN' },
  { value: 'JOINED', label: 'Joined', labelKey: 'COPY_JOINED' },
  { value: 'REJECTED', label: 'Rejected', labelKey: 'COPY_REJECTED' },
] as const;

export const REFERRAL_REWARD_STATUS_VALUES = ['PENDING', 'CLAIMED', 'N/A'] as const;
