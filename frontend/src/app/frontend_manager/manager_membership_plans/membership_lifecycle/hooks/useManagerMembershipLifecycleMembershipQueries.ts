// DATA FLOW: Feature API/Query → module query hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import { ManagerMembershipLifecycleDomainError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';

const OVERVIEW_STALE_TIME_MS = 60_000;
const OVERVIEW_GC_TIME_MS = 300_000;

/** Fetches authoritative live membership overview state with tenant/branch/user cache isolation. */
export function useManagerMembershipLifecycleMembershipOverviewQuery() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const fallback = t('ERROR_LOAD_OVERVIEW_FALLBACK');
  return useQuery({
    queryKey: ManagerMembershipLifecycleQueryKeys.membershipOverview(scope),
    queryFn: async () => {
      const response = await ManagerMembershipLifecycleApi.fetchMembershipOverview();
      if (!response.success || !response.data) {
        throw new ManagerMembershipLifecycleDomainError(response.message || fallback, {
          statusCode: response.success ? undefined : response.statusCode,
          errorCode: response.success ? undefined : response.errorCode,
          validationErrors: response.success ? undefined : response.validationErrors,
        });
      }
      return response.data;
    },
    staleTime: OVERVIEW_STALE_TIME_MS,
    gcTime: OVERVIEW_GC_TIME_MS,
  });
}
