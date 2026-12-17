'use client';

// RESPONSIBILITY: Owns URL-synced filter/pagination state and TanStack Query v5 server state for Payout History.
// DATA FLOW: URL search params -> useSuperadminAffiliatesPayoutHistoryPage -> affiliatesPayoutHistoryApi.fetchPayoutHistory.

import { useCallback, useMemo } from 'react';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useUrlState } from '@/hooks/useUrlState';

import { affiliatesPayoutHistoryApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.api';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.query_keys';
import { SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import {
  buildPayoutHistoryQueryParams,
  normalizePayoutHistoryUrlState,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/utils/SuperadminAffiliatesPayoutHistoryQueryUtils';

import type { AffiliatePayoutStatusFilter } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

/**
 * @description Executes URL-synced, debounced payout history queries with TanStack Query v5 keepPreviousData.
 * @dependencies Uses useUrlState, useDebouncedValue (300ms), affiliatesPayoutHistoryApi, and query keys.
 * @edge-case Supports both meta-paginated backend responses and full-array responses gracefully without mock fallbacks.
 */
export function useSuperadminAffiliatesPayoutHistoryPage() {
  const { getParam, setParam } = useUrlState();
  const searchQuery = getParam('search', '');
  const { statusFilter, currentPage, pageLimit } = normalizePayoutHistoryUrlState({
    status: getParam('status', SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER),
    page: getParam('page', '1'),
    limit: getParam('limit', '10'),
  });
  const debouncedSearch = useDebouncedValue(searchQuery, 300);

  const setSearchQuery = useCallback(
    (value: string) => {
      setParam('search', value);
      setParam('page', '1');
    },
    [setParam],
  );

  const setStatusFilter = useCallback(
    (value: AffiliatePayoutStatusFilter) => {
      setParam('status', value);
      setParam('page', '1');
    },
    [setParam],
  );

  const setPage = useCallback((page: number) => setParam('page', String(page)), [setParam]);

  const setPageLimit = useCallback(
    (limit: number) => {
      setParam('limit', String(limit));
      setParam('page', '1');
    },
    [setParam],
  );

  const clearFilters = useCallback(() => {
    setParam('search', '');
    setParam('status', SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER);
    setParam('page', '1');
  }, [setParam]);

  const queryParams = useMemo(
    () =>
      buildPayoutHistoryQueryParams({
        searchQuery: debouncedSearch,
        statusFilter,
        currentPage,
        pageLimit,
      }),
    [debouncedSearch, statusFilter, currentPage, pageLimit],
  );

  const queryKey = useMemo(() => SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.list(queryParams), [queryParams]);

  const query = useQuery({
    queryKey,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await affiliatesPayoutHistoryApi.fetchPayoutHistory(queryParams);
      if (!response.success) {
        const err = new Error(response.message);
        err.name = 'SuperadminAffiliatesPayoutHistoryApiError';
        throw err;
      }
      return response;
    },
  });

  const records = query.data?.data ?? [];
  const totalRecords = query.data?.meta?.total ?? records.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageLimit));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  return {
    payouts: records,
    totalRecords,
    totalPages,
    currentPage: safeCurrentPage,
    pageSize: pageLimit,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    setPage,
    setPageLimit,
    clearFilters,
  };
}
