"use client";
// RESPONSIBILITY: Coordinates Gym Health Alerts query state, 60-second refresh, severity/search filters, and pessimistic dismiss behavior.
// DATA FLOW: module API / client state → useAdminGymHealthAlertsLogic → consuming Admin feature component.

import { ADMIN_GYM_HEALTH_ALERTS_QUERY_KEYS, isSameHealthAlertsTenantScope } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/constants/AdminGymsHealthAlertsMonitoringQueryKeys';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAdminGymHealthAlertsDebounce } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringDebounce';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringConfirm';
import { AdminGymHealthAlertsApi } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/api/admin_gyms_health_alerts_monitoring_api';
import { useAdminGymHealthAlertsStore } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/state/useAdminGymsHealthAlertsMonitoringStore';
import { useAdminGymHealthAlertsMutations } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringMutations';
/** @description useAdminGymHealthAlertsLogic: Coordinates Gym Health Alerts query state, 60-second refresh, severity/search filters, and pessimistic dismiss behavior. @dependencies Consumes AdminGymHealthAlertsQueryKeys, useAdminNavigationLayoutConfirm, AdminGymHealthAlertsApi, useAdminGymHealthAlertsStore, useAdminGymHealthAlertsMutations. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminGymHealthAlertsLogic() {
  const { user } = usePermissions();
  const t = useTranslations();
  const searchParams = useSearchParams();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const { severityFilter, search, setSeverityFilter, setSearch } = useAdminGymHealthAlertsStore();

  const selectedBranchId = searchParams.get('branchId') || 'all';
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: selectedBranchId, role: user?.role, userId: user?.id }),
    [user?.tenantId, selectedBranchId, user?.role, user?.id],
  );

  const urlSearch = searchParams.get('search') || searchParams.get('branch') || '';
  const lastUrlSearchRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastUrlSearchRef.current === urlSearch) return;
    lastUrlSearchRef.current = urlSearch;
    if (urlSearch) {
      setSearch(urlSearch);
    }
  }, [urlSearch, setSearch]);

  const debouncedSearch = useAdminGymHealthAlertsDebounce(search, 300);
  const activeBranchId = selectedBranchId !== 'all' ? selectedBranchId : undefined;
  const queryParams = {
    severity: severityFilter === 'all' ? undefined : severityFilter,
    search: debouncedSearch.trim() || undefined,
    branchId: activeBranchId,
    limit: 100,
  };
  const alertsQuery = useQuery({
    queryKey: ADMIN_GYM_HEALTH_ALERTS_QUERY_KEYS.scopedKey(tenantScope, 'list', queryParams),
    queryFn: () => AdminGymHealthAlertsApi.fetchAlerts(queryParams),
    refetchInterval: 60_000,
    staleTime: 30_000,
    placeholderData: (previousData, previousQuery) =>
      isSameHealthAlertsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });
  const summaryQuery = useQuery({
    queryKey: ADMIN_GYM_HEALTH_ALERTS_QUERY_KEYS.scopedKey(tenantScope, 'summary'),
    queryFn: () => AdminGymHealthAlertsApi.fetchSummary(activeBranchId),
    staleTime: 60_000,
    placeholderData: (previousData, previousQuery) =>
      isSameHealthAlertsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const { dismissMutation, getIntentKey, clearIntentKey } = useAdminGymHealthAlertsMutations();

  const dismissAlert = useCallback(async (id: string, title: string) => {
    const intentId = `dismiss:${id}`;
    const confirmed = await confirm({ title: t('gym-health-alerts.AdminGymHealthAlertsConfirm.dismissTitle'), message: t('gym-health-alerts.AdminGymHealthAlertsConfirm.dismissMessage', { title }), confirmText: t('gym-health-alerts.AdminGymHealthAlertsConfirm.dismissConfirm'), type: 'warning' });
    if (!confirmed) { clearIntentKey(intentId); return; }
    dismissMutation.mutate({ id, idempotencyKey: getIntentKey(intentId) });
  }, [clearIntentKey, confirm, dismissMutation, getIntentKey, t]);

  return {
    alerts: alertsQuery.data?.data ?? [],
    kpis: summaryQuery.data?.data ?? null,
    status: alertsQuery.status,
    hasActiveFilters: severityFilter !== 'all' || Boolean(search.trim()),
    retryAlerts: alertsQuery.refetch,
    retrySummary: summaryQuery.refetch,
    summaryStatus: summaryQuery.status,
    severityFilter,
    search,
    setSeverityFilter,
    setSearch,
    dismissAlert,
  };
}
