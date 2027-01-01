'use client';

// RESPONSIBILITY: Owns URL-synced filter/pagination state and TanStack Query v5 server state for Payout History.
// DATA FLOW: URL search params -> useSuperadminAffiliatesPayoutHistoryPage -> affiliatesPayoutHistoryApi.fetchPayoutHistory.

import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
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
 * @dependencies Uses usePermissions, next/navigation (atomic multi-param replace), useDebouncedValue (300ms), affiliatesPayoutHistoryApi, and query keys.
 * @edge-case Prevents stale searchParams overwrites when updating filter + page atomically, prevents previous scope flash, and masks 5xx errors.
 */
export function useSuperadminAffiliatesPayoutHistoryPage() {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('search') ?? '';
  const { statusFilter, currentPage, pageLimit } = normalizePayoutHistoryUrlState({
    status: searchParams.get('status') ?? SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER,
    page: searchParams.get('page') ?? '1',
    limit: searchParams.get('limit') ?? '10',
  });
  const debouncedSearch = useDebouncedValue(searchQuery, 300);

  const setParams = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === '') next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const setSearchQuery = useCallback(
    (value: string) => {
      setParams({ search: value, page: '1' });
    },
    [setParams],
  );

  const setStatusFilter = useCallback(
    (value: AffiliatePayoutStatusFilter) => {
      setParams({ status: value, page: '1' });
    },
    [setParams],
  );

  const setPage = useCallback((page: number) => setParams({ page: String(page) }), [setParams]);

  const setPageLimit = useCallback(
    (limit: number) => {
      setParams({ limit: String(limit), page: '1' });
    },
    [setParams],
  );

  const clearFilters = useCallback(() => {
    setParams({
      search: '',
      status: SUPERADMIN_AFFILIATE_PAYOUT_ALL_FILTER,
      page: '1',
    });
  }, [setParams]);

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
