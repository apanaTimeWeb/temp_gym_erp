"use client";
// RESPONSIBILITY: Fetches Admin subscription usage for the shell-level warning banner without owning business mutations.
// DATA FLOW: Admin usage query/state → useAdminUsageAlert → AdminUsageAlert shell component.

/**
 * @description useAdminUsageAlert derives the UI alert state for usage-limit messaging without owning server state.
 * @dependencies Consumes only the owning module form/schema/mutation contract.
 * @edge-case Preserves validation, cancel, and failed-submit recovery without leaking business state.
 */
import { ADMIN_USAGE_QUERY_KEYS, type AdminUsageQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/constants/AdminBillingUsageAnalyticsQueryKeys';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminUsageApi } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/api/admin_billing_usage_analytics_api';
import { USAGE_WARNING_THRESHOLD } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/constants/AdminBillingUsageAnalyticsConstants';
import type { AdminUsageData } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/types/AdminBillingUsageAnalyticsTypes';

function isSameUsageTenantScope(previousKey: readonly unknown[] | undefined, scope: AdminUsageQueryTenantScope): boolean {
  const prevScope = previousKey?.[1];
  if (!prevScope || typeof prevScope !== 'object') return false;
  const candidate = prevScope as AdminUsageQueryTenantScope;
  return (candidate.tenantId ?? null) === (scope.tenantId ?? null) && (candidate.userId ?? null) === (scope.userId ?? null);
}

/** Coordinates UsageAlert state, data flow, and feature behavior. */
export function useAdminUsageAlert() {
  const [isVisible, setIsVisible] = useState(true);
  const { user } = usePermissions();
  const tenantScope: AdminUsageQueryTenantScope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const query = useQuery({
    queryKey: ADMIN_USAGE_QUERY_KEYS.scopedKey(tenantScope, 'current'),
    queryFn: async () => (await AdminUsageApi.fetchMyUsage()).data,
    placeholderData: (previousData, previousQuery) =>
      isSameUsageTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 60_000,
  });

  const rawData = query.data as { data?: AdminUsageData } | AdminUsageData | null | undefined;
  const usageData: AdminUsageData | null =
    rawData && typeof rawData === 'object' && 'data' in rawData && rawData.data
      ? rawData.data
      : (rawData as AdminUsageData | null | undefined) ?? null;
  const getUsageRatio = (used: number, limit: number) => limit > 0 ? used / limit : 0;
  const maxRatio = usageData
    ? Math.max(
        getUsageRatio(usageData.smsSent, usageData.smsLimit),
        getUsageRatio(usageData.databaseGb + usageData.mediaGb, usageData.storageLimitGb),
        getUsageRatio(usageData.activeMembers, usageData.memberLimit),
        getUsageRatio(usageData.staffCount, usageData.staffLimit),
        getUsageRatio(usageData.branchCount, usageData.branchLimit),
        getUsageRatio(usageData.apiCallsToday, usageData.apiCallsLimit),
      )
    : 0;

  return {
    usageData,
    isVisible,
    setIsVisible,
    shouldShow: Boolean(usageData && isVisible && maxRatio >= USAGE_WARNING_THRESHOLD),
    isLimitReached: maxRatio >= 1,
    maxRatio,
  };
}
