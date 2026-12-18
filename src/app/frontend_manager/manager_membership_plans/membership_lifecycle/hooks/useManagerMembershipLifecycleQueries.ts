// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import { ManagerMembershipLifecycleQueryKeys } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';

const PLANS_STALE_TIME_MS = 60_000;
const PLANS_GC_TIME_MS = 300_000;

/**
 * @description useFetchPlans owns the plans feature-level list query with tenant/user cache isolation.
 * @dependencies Uses feature-owned APIs, query keys, and approved global infrastructure only.
 * @edge-case Throws ManagerInfrastructureDomainError on !res.success so the UI renders real backend errors without mock fallbacks.
 */
export function useFetchPlans(params?: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerMembershipLifecycleQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerMembershipLifecycleApi.fetchPlans(params);
      if (!res.success || !res.data) {
        throw new ManagerInfrastructureDomainError(res.message || 'Unable to load membership plans');
      }
      return res.data;
    },
    staleTime: PLANS_STALE_TIME_MS,
    gcTime: PLANS_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

