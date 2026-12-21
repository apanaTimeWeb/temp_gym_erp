"use client";
// RESPONSIBILITY: Owns the Admin Dashboard server-state query and keeps date/branch identity in the query key and request.
// DATA FLOW: URL range/date state + Admin branch selector -> Dashboard API -> TanStack Query -> dashboard views.

import { ADMIN_DASHBOARD_QUERY_KEYS, type AdminDashboardQueryTenantScope } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/constants/AdminDashboardOverviewQueryKeys';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import { AdminDashboardApi } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview_api';
import { isValidAdminDashboardDateRange } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewDateRangeUtils';
import { resolveAdminDashboardSafeErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/AdminDashboardOverviewSafeError';
import { usePermissions } from '@/lib/usePermissions';

/** Prevents leaking stale dashboard stats across tenant or user scope changes during refetch. */
export function isSameDashboardTenantScope(
  previousKey: readonly unknown[] | undefined,
  tenantScope: AdminDashboardQueryTenantScope,
): boolean {
  if (!previousKey) return false;
  return (
    previousKey[2] === (tenantScope.tenantId ?? 'default') &&
    previousKey[3] === (tenantScope.userId ?? 'anonymous')
  );
}

/** @description useAdminDashboardLogic: Owns the Admin Dashboard server-state query and keeps date/branch identity in the query key and request. @dependencies Consumes AdminDashboardQueryKeys, AdminDashboardOverviewSafeError, AdminDashboardApi. @edge-case Prevents cross-tenant placeholderData bleed and redacts unsafe 5xx/JS/SQL error messages. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminDashboardLogic() {
  const searchParams = useSearchParams();
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminDashboardQueryTenantScope>(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const selectedBranchId = searchParams.get('branchId') || 'all';
  const range = searchParams.get('range') || 'this_month';
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;
  const isDateRangeValid = range !== 'custom' || (!!startDate && !!endDate && isValidAdminDashboardDateRange(startDate, endDate));

  const query = useQuery({
    queryKey: ADMIN_DASHBOARD_QUERY_KEYS.scopedKey(tenantScope, 'stats', { range, startDate, endDate, branchId: selectedBranchId }),
    queryFn: () => AdminDashboardApi.fetchDashboardStats({ range, startDate, endDate, branchId: selectedBranchId === 'all' ? undefined : selectedBranchId }).then((response) => response.data),
    staleTime: 60 * 1000,
    enabled: isDateRangeValid,
    placeholderData: (prev, previousQuery) =>
      isSameDashboardTenantScope(previousQuery?.queryKey, tenantScope) ? prev : undefined,
  });

  const error = !isDateRangeValid
    ? t('dashboard.admin_dashboard_date_filter.invalidRange')
    : query.error
      ? resolveAdminDashboardSafeErrorMessage(query.error, t('dashboard.DashboardError.text_22b2c820bf'))
      : '';

  return {
    stats: query.data ?? null,
    status: !isDateRangeValid ? 'error' as const : query.status,
    error,
    isDateRangeValid,
    retry: query.refetch,
  };
}
