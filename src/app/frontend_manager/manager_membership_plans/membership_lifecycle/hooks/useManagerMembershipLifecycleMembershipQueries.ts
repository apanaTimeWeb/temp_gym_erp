// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';

const OVERVIEW_STALE_TIME_MS = 60_000;
const OVERVIEW_GC_TIME_MS = 300_000;

/**
 * @description useManagerMembershipLifecycleMembershipOverviewQuery fetches authoritative live membership overview state with tenant/user cache isolation.
 * @dependencies Uses feature-owned APIs, query keys, and approved global infrastructure only.
 * @edge-case Surfaces real loading, empty, and ManagerInfrastructureDomainError states without seeding production UI from mock fixtures.
 */
export function useManagerMembershipLifecycleMembershipOverviewQuery() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerMembershipLifecycleQueryKeys.membershipOverview(scope),
    queryFn: async () => {
      const response = await ManagerMembershipLifecycleApi.fetchMembershipOverview();
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load membership overview');
      }
      return response.data;
    },
    staleTime: OVERVIEW_STALE_TIME_MS,
    gcTime: OVERVIEW_GC_TIME_MS,
  });
}
