'use client';

// RESPONSIBILITY: Owns Affiliates page server-query state and derived pagination metadata.
// DATA FLOW: normalized URL filters -> affiliatesApi.fetchAffiliates -> TanStack Query v5 -> page hook.

import { useMemo } from 'react';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { affiliatesApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.api';
import { SUPERADMIN_AFFILIATES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.query_keys';
import { createSuperadminAffiliatesFormApiError } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormApiErrors';
import { buildSuperadminAffiliatesQueryParams } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementQueryUtils';

import type {
  Affiliate,
  AffiliateStatusFilter,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';

/**
 * @description Executes paginated, filtered affiliate list queries with TanStack Query v5 keepPreviousData.
 * @dependencies Uses affiliatesApi.fetchAffiliates and SUPERADMIN_AFFILIATES_QUERY_KEYS.
 * @edge-case Throws structured FormApiError when !response.success rather than falling back to mock fixtures.
 */
export function useSuperadminAffiliatesManagementPageQueries({
  searchQuery,
  statusFilter,
  startDate,
  endDate,
  currentPage,
  pageLimit,
}: {
  searchQuery: string;
  statusFilter: AffiliateStatusFilter;
  startDate: string;
  endDate: string;
  currentPage: number;
  pageLimit: number;
}) {
  const queryParams = useMemo(
    () =>
      buildSuperadminAffiliatesQueryParams({
        searchQuery,
        statusFilter,
        startDate,
        endDate,
        currentPage,
        pageLimit,
      }),
    [searchQuery, statusFilter, startDate, endDate, currentPage, pageLimit],
  );
  const queryKey = useMemo(() => SUPERADMIN_AFFILIATES_QUERY_KEYS.list(queryParams), [queryParams]);

  const affiliatesQuery = useQuery({
    queryKey,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await affiliatesApi.fetchAffiliates(queryParams);
      if (!response.success) {
        throw createSuperadminAffiliatesFormApiError(response);
      }
      return response;
    },
  });

  const affiliates: Affiliate[] = affiliatesQuery.data?.data ?? [];
  const total = affiliatesQuery.data?.meta?.total ?? affiliates.length;

  return {
    affiliates,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageLimit)),
    status: affiliatesQuery.status,
    isError: affiliatesQuery.isError,
    retryAffiliates: affiliatesQuery.refetch,
  };
}
