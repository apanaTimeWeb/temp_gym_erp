"use client";
// RESPONSIBILITY: Coordinates live backend executive overview query state and active chart tab selection.
// DATA FLOW: usePermissions + TanStack Query → fetchCrossDomainOverview → AdminReportsCrossDomainOverview UI.

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { fetchCrossDomainOverview } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/api/admin_reports_cross_domain_overview.api';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/api/admin_reports_cross_domain_overview.query_keys';
import type { AdminReportsOverviewChartTab } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

/** Loads multi-domain executive overview analytics scoped to the active tenant and role. */
export function useAdminReportsCrossDomainOverview() {
  const [activeChartTab, setActiveChartTab] = useState<AdminReportsOverviewChartTab>('financial');
  const { user } = usePermissions();

  const tenantScope = useMemo(
    () => ({
      tenantId: user?.tenantId,
      branchId: 'all',
      role: user?.role,
      userId: user?.id,
    }),
    [user?.tenantId, user?.role, user?.id],
  );

  const overviewQuery = useQuery({
    queryKey: ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_QUERY_KEYS.overview(tenantScope),
    queryFn: () => fetchCrossDomainOverview(),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });

  return {
    activeChartTab,
    setActiveChartTab,
    overview: overviewQuery.data?.data ?? null,
    isPending: overviewQuery.isPending,
    isFetching: overviewQuery.isFetching,
    isError: overviewQuery.isError,
    refetch: overviewQuery.refetch,
  };
}
