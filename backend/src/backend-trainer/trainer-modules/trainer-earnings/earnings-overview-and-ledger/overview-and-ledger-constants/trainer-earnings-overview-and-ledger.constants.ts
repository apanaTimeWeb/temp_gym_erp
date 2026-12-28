// RESPONSIBILITY: Owns local constants, enums, endpoints, events, and message keys for earnings-overview-and-ledger (Rules 0H, 49, 95, 109).
// FLOW: Imported locally by earnings-overview-and-ledger controllers, services, repositories, DTOs, and tests (strict WET).

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const TRAINER_EARNINGS_PAYOUT_STATUSES = ['pending', 'processing', 'settled'] as const;
export type TrainerEarningsPayoutStatus = (typeof TRAINER_EARNINGS_PAYOUT_STATUSES)[number];

export const TRAINER_EARNINGS_STATUS_FILTERS = ['ALL', ...TRAINER_EARNINGS_PAYOUT_STATUSES] as const;
export type TrainerEarningsStatusFilter = (typeof TRAINER_EARNINGS_STATUS_FILTERS)[number];

export const TRAINER_EARNINGS_ENTRY_TYPES = ['Session', 'Bonus', 'Commission'] as const;
export type TrainerEarningsEntryType = (typeof TRAINER_EARNINGS_ENTRY_TYPES)[number];

export const TRAINER_EARNINGS_TYPE_FILTERS = ['ALL', ...TRAINER_EARNINGS_ENTRY_TYPES] as const;
export type TrainerEarningsTypeFilter = (typeof TRAINER_EARNINGS_TYPE_FILTERS)[number];

export const TRAINER_EARNINGS_SORT_FIELDS = ['date', 'description', 'amount', 'type', 'status'] as const;
export type TrainerEarningsSortField = (typeof TRAINER_EARNINGS_SORT_FIELDS)[number];

export const TRAINER_EARNINGS_SORT_DIRECTIONS = ['asc', 'desc'] as const;
export type TrainerEarningsSortDirection = (typeof TRAINER_EARNINGS_SORT_DIRECTIONS)[number];

export const TRAINER_EARNINGS_AUDIT_ENTITY = 'salary_advances';
export const TRAINER_EARNINGS_DEFAULT_CURRENCY = 'INR';
export const TRAINER_EARNINGS_MIN_ADVANCE_MINOR = 100_000;
export const TRAINER_EARNINGS_MAX_ADVANCE_MINOR = 5_000_000;
export const TRAINER_EARNINGS_MAX_REASON_LEN = 300;
export const TRAINER_EARNINGS_MAX_SEARCH_LEN = 120;
export const TRAINER_EARNINGS_DEFAULT_PAGE = 1;
export const TRAINER_EARNINGS_DEFAULT_LIMIT = 10;

export const TRAINER_EARNINGS_ENDPOINTS = {
  ADVANCE_REQUEST: 'POST:/api/v1/trainer/trainer_earnings/advance-request',
} as const;

export const TRAINER_EARNINGS_EVENTS = {
  ADVANCE_REQUESTED: EVENT_REGISTRY.TRAINER.EARNINGS_ADVANCE_REQUESTED,
} as const;

export const TRAINER_EARNINGS_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_EARNINGS.AUTH.UNAUTHENTICATED',
  STAFF_MISSING: 'TRAINER_EARNINGS.STAFF.NOT_FOUND',
  INVALID_DATE_RANGE: 'TRAINER_EARNINGS.DATE_RANGE.INVALID',
  INVALID_AMOUNT: 'TRAINER_EARNINGS.ADVANCE.INVALID_AMOUNT',
  INVALID_REASON: 'TRAINER_EARNINGS.ADVANCE.INVALID_REASON',
  PENDING_ADVANCE_EXISTS: 'TRAINER_EARNINGS.ADVANCE.DUPLICATE_PENDING',
} as const;

export const TRAINER_EARNINGS_MESSAGES = {
  DATA_FETCHED: 'Earnings data fetched successfully',
  KPIS_FETCHED: 'Earnings KPIs fetched successfully',
  PENDING_FETCHED: 'Pending payouts fetched successfully',
  HISTORY_FETCHED: 'Earnings history fetched successfully',
  ADVANCE_REQUESTED: 'Advance payout request submitted.',
} as const;
