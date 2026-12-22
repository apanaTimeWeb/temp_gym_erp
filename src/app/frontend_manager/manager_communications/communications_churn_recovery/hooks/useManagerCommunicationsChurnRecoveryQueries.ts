// DATA FLOW: Verified session identity → tenant-scoped TanStack Query v5 hooks → churn-recovery table and KPIs.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type ChurnRecoveryQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.query_keys';
import { ManagerCommunicationsChurnRecoveryDomainError } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.domain_error';

const CHURN_MEMBERS_STALE_TIME_MS = 1000 * 60 * 3;
const CHURN_KPIS_STALE_TIME_MS = 1000 * 60 * 5;
const CHURN_GC_TIME_MS = 1000 * 60 * 10;

/** Derives tenant/user scope from the verified server session hook (never synchronous null getUser()). */
export function useChurnRecoveryTenantScope(): ChurnRecoveryQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Coordinates tenant-scoped TanStack Query fetching with partial-failure isolation for churned members and churn KPIs.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, ManagerCommunicationsCampaignsQueryKeys, and usePermissions().
 * @edge-case Scope-guards placeholderData so stale tenant rows never leak across session switches; KPI failures never hide the members table.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryQueries(providedScope?: ChurnRecoveryQueryTenantScope) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const resolvedScope = useChurnRecoveryTenantScope();
  const scope = providedScope ?? resolvedScope;

  const membersQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.churnMembers(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchChurnedMembers();
      if (!response.success) {
        throw new ManagerCommunicationsChurnRecoveryDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    staleTime: CHURN_MEMBERS_STALE_TIME_MS,
    gcTime: CHURN_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      const sameScope =
        Array.isArray(prevKey) &&
        prevKey[2] === (scope.tenantId ?? 'anon-tenant') &&
        prevKey[3] === (scope.branchId ?? 'all') &&
        prevKey[4] === (scope.userId ?? 'anon');
      return sameScope ? previousData : undefined;
    },
  });

  const kpisQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.churnKpis(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchChurnKPIs();
      if (!response.success) {
        throw new ManagerCommunicationsChurnRecoveryDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    staleTime: CHURN_KPIS_STALE_TIME_MS,
    gcTime: CHURN_GC_TIME_MS,
  });

  const retryMembers = async () => {
    await membersQuery.refetch();
  };

  const retryKpis = async () => {
    await kpisQuery.refetch();
  };

  const retryChurn = async () => {
    await Promise.all([membersQuery.refetch(), kpisQuery.refetch()]);
  };

  return {
    scope,
    churnedMembers: membersQuery.data?.data ?? [],
    churnLoading: membersQuery.isPending,
    churnError: membersQuery.isError,
    churnErrorValue: membersQuery.error,
    churnKPIs: kpisQuery.data?.data ?? undefined,
    churnKPIsLoading: kpisQuery.isPending,
    churnKPIsError: kpisQuery.isError,
    churnKPIError: kpisQuery.error,
    retryMembers,
    retryKpis,
    retryChurn,
  };
}
