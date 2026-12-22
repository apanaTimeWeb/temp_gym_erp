// DATA FLOW: Module API → TanStack Query → consuming referrals_rewards UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import {
  isSameReferralsScope,
  ManagerReferralsRewardsQueryKeys,
} from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.query_keys';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/constants/ManagerReferralsRewardsLocalPaginationDefaults';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';

const REFERRALS_KPIS_STALE_TIME_MS = 1000 * 60 * 5;
const REFERRALS_LIST_STALE_TIME_MS = 1000 * 60 * 2;
const REFERRALS_GC_TIME_MS = 300_000;

/** Owns Manager Referrals KPI and paginated-list TanStack Query server state with tenant/branch/user isolation. */
export function useManagerReferralsRewardsQueries(page: number, search: string, status: string) {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const kpiFallback = t('ERROR_LOAD_KPIS_FALLBACK');
  const listFallback = t('ERROR_LOAD_LIST_FALLBACK');
  const kpisQuery = useQuery({
    queryKey: ManagerReferralsRewardsQueryKeys.kpis(scope),
    queryFn: async () => {
      const res = await ManagerReferralsRewardsApi.fetchReferralKPIs();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || kpiFallback);
      return res;
    },
    staleTime: REFERRALS_KPIS_STALE_TIME_MS,
    gcTime: REFERRALS_GC_TIME_MS,
  });
  const listQuery = useQuery({
    queryKey: ManagerReferralsRewardsQueryKeys.list({ page, search, status }, scope),
    queryFn: async () => {
      const res = await ManagerReferralsRewardsApi.fetchReferrals({ page, limit: MANAGER_ITEMS_PER_PAGE, search, status });
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || listFallback);
      return res;
    },
    staleTime: REFERRALS_LIST_STALE_TIME_MS,
    gcTime: REFERRALS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameReferralsScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
  return { kpisQuery, listQuery };
}
