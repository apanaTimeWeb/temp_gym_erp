// RESPONSIBILITY: Centralizes cache config, period/filter/sort enums, error codes, and safe messages for finance-branch-profit-and-loss.
// FLOW: DTOs/Domain/Repo/Service/Controller -> shared module constants.

export const BRANCH_PNL_PERIODS = [
  'THIS_MONTH',
  'LAST_MONTH',
  'Q1',
  'Q2',
  'Q3',
  'Q4',
  'THIS_YEAR',
] as const;

export type BranchPnlPeriod = (typeof BRANCH_PNL_PERIODS)[number];

export const BRANCH_PNL_STATUS_FILTERS = ['ALL', 'PROFITABLE', 'BREAKEVEN', 'LOSS'] as const;
export type BranchPnlStatusFilter = (typeof BRANCH_PNL_STATUS_FILTERS)[number];

export const BRANCH_PNL_SORT_KEYS = ['branchName', 'revenue', 'expenses', 'netProfit', 'marginPct'] as const;
export type BranchPnlSortKey = (typeof BRANCH_PNL_SORT_KEYS)[number];

export const BRANCH_PNL_SORT_DIRS = ['asc', 'desc'] as const;
export type BranchPnlSortDir = (typeof BRANCH_PNL_SORT_DIRS)[number];

export const BRANCH_PNL_CACHE_CONFIG = {
  NAMESPACE: 'admin_branch_pnl',
  TTL_SECONDS: 45,
} as const;

export const BRANCH_PNL_DEFAULTS = {
  TIMEZONE: 'Asia/Kolkata',
  CURRENCY: 'INR',
} as const;

export const BRANCH_PNL_ERROR_CODES = {
  UNAUTHENTICATED: 'BRANCH_PNL.AUTH.UNAUTHENTICATED',
  QUERY_FAILED: 'BRANCH_PNL.QUERY.FAILED',
} as const;

export const BRANCH_PNL_MESSAGES = {
  LIST_OK: 'Branch profit and loss report fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access branch profit and loss report.',
  ERR_QUERY_FAILED: 'Unable to load branch profit and loss report at this time.',
} as const;
