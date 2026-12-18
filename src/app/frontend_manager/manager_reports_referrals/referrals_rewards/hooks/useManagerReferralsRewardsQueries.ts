// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/ManagerReferralsRewardsLocalPaginationDefaults';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';
import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import { ManagerReferralsRewardsQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.query_keys';

const REFERRALS_KPIS_STALE_TIME_MS = 1000 * 60 * 5;
const REFERRALS_LIST_STALE_TIME_MS = 1000 * 60 * 2;
const REFERRALS_GC_TIME_MS = 300_000;

/**
 * @description Owns Manager Referrals KPI and paginated-list TanStack Query server state with tenant/user cache isolation.
 * @dependencies Uses ManagerReferralsRewardsApi, ManagerReferralsRewardsQueryKeys, and the approved pagination default.
 * @edge-case Keeps KPI state independent from list filters and isolates cache entries across tenants/users.
 */
export function useManagerReferralsRewardsQueries(page: number, search: string, status: string) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const kpisQuery = useQuery({
    queryKey: ManagerReferralsRewardsQueryKeys.kpis(scope),
    queryFn: async () => {
      const res = await ManagerReferralsRewardsApi.fetchReferralKPIs();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load referral KPIs');
      return res;
    },
    staleTime: REFERRALS_KPIS_STALE_TIME_MS,
    gcTime: REFERRALS_GC_TIME_MS,
  });
  const listQuery = useQuery({
    queryKey: ManagerReferralsRewardsQueryKeys.list({ page, search, status }, scope),
    queryFn: async () => {
      const res = await ManagerReferralsRewardsApi.fetchReferrals({ page, limit: MANAGER_ITEMS_PER_PAGE, search, status });
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load referrals');
      return res;
    },
    staleTime: REFERRALS_LIST_STALE_TIME_MS,
    gcTime: REFERRALS_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
  return { kpisQuery, listQuery };
}
