import { StatusCodes } from 'http-status-codes';

import {
  SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER,
  SUPERADMIN_AFFILIATE_PAYOUT_STATUS_FILTERS,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';

import type { AffiliatePayoutStatusFilter } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

const UNSAFE_ERROR_PATTERN =
  /(?:stack|trace|sql|prisma|postgres|mongodb|mongoose|sequelize|syntaxerror|typeerror|referenceerror|econnrefused|etimedout|enotfound|internal server|exception|at\s+\S+\s*\()/i;

/** Masks 5xx and internal infrastructure error messages before surfacing them in errors or UI. */
export function sanitizeSuperadminAffiliatesPayoutHistoryMessage(
  message: unknown,
  statusCode: number | undefined,
  fallback: string,
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export interface PayoutHistoryRawUrlState {
  status: string;
  page: string;
  limit: string;
}

export interface PayoutHistoryNormalizedUrlState {
  statusFilter: AffiliatePayoutStatusFilter;
  currentPage: number;
  pageLimit: number;
}

function parsePositiveInteger(value: string, fallback: number): number {
  if (!/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/** Validates untrusted query-string values before sending API requests. */
export function normalizePayoutHistoryUrlState(input: PayoutHistoryRawUrlState): PayoutHistoryNormalizedUrlState {
  const statusFilter = (SUPERADMIN_AFFILIATE_PAYOUT_STATUS_FILTERS as readonly string[]).includes(input.status)
    ? (input.status as AffiliatePayoutStatusFilter)
    : SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER;

  return {
    statusFilter,
    currentPage: parsePositiveInteger(input.page, 1),
    pageLimit: Math.min(parsePositiveInteger(input.limit, 10), 100),
  };
}

/** Builds normalized server-query parameters for payout history requests. */
export function buildPayoutHistoryQueryParams(input: {
  searchQuery: string;
  statusFilter: AffiliatePayoutStatusFilter;
  currentPage: number;
  pageLimit: number;
}): Record<string, string> {
  const params: Record<string, string> = {
    page: String(input.currentPage),
    limit: String(input.pageLimit),
  };
  if (input.searchQuery.trim()) params.search = input.searchQuery.trim();
  if (input.statusFilter !== SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER) params.status = input.statusFilter;
  return params;
}
