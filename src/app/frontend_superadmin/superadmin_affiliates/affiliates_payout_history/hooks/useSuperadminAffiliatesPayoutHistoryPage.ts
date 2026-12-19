'use client';

// RESPONSIBILITY: Owns URL-synced filter/pagination state and TanStack Query v5 server state for Payout History.
// DATA FLOW: URL search params -> useSuperadminAffiliatesPayoutHistoryPage -> affiliatesPayoutHistoryApi.fetchPayoutHistory.

import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useUrlState } from '@/hooks/useUrlState';
import { usePermissions } from '@/lib/usePermissions';

import { affiliatesPayoutHistoryApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.api';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.query_keys';
import { SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import {
  buildPayoutHistoryQueryParams,
  normalizePayoutHistoryUrlState,
  sanitizeSuperadminAffiliatesPayoutHistoryMessage,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/utils/SuperadminAffiliatesPayoutHistoryQueryUtils';

import type { AffiliatePayoutStatusFilter } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/types/superadmin_affiliates_payout_history.types';

/**
 * @description Executes URL-synced, debounced payout history queries with scope-safe TanStack Query v5 placeholderData.
 * @dependencies Uses usePermissions, useUrlState, useDebouncedValue (300ms), affiliatesPayoutHistoryApi, and query keys.
 * @edge-case Prevents previous tenant/user rows from flashing on scope changes and masks 5xx/internal error messages.
 */
export function useSuperadminAffiliatesPayoutHistoryPage() {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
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

  const queryKey = useMemo(
    () => SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.scopedList(scope, queryParams),
    [scope, queryParams],
  );

  const query = useQuery({
    queryKey,
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[2] as { tenantId?: string; userId?: string } | undefined;
      const nextScope = queryKey[2];
      if (!prevScope || prevScope.tenantId !== nextScope.tenantId || prevScope.userId !== nextScope.userId) {
        return undefined;
      }
      return previousData;
    },
    queryFn: async () => {
      const response = await affiliatesPayoutHistoryApi.fetchPayoutHistory(queryParams);
      if (!response.success) {
        const safeMessage = sanitizeSuperadminAffiliatesPayoutHistoryMessage(
          response.message,
          response.statusCode,
          'The request could not be completed.',
        );
        const err = new Error(safeMessage);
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
