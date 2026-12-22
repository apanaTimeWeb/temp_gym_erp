// DATA FLOW: Feature API/Query → module query hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembershipLifecycleApi } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.api';
import {
  isSameMembershipLifecycleScope,
  ManagerMembershipLifecycleQueryKeys,
} from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/api/manager_membership_lifecycle.query_keys';
import { ManagerMembershipLifecycleDomainError } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/utils/ManagerMembershipLifecycleDomainError';

const PLANS_STALE_TIME_MS = 60_000;
const PLANS_GC_TIME_MS = 300_000;

/** Owns the plans feature-level list query with tenant/branch/user cache isolation and guarded placeholderData. */
export function useFetchPlans(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const fallback = t('ERROR_LOAD_PLANS_FALLBACK');
  return useQuery({
    queryKey: ManagerMembershipLifecycleQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerMembershipLifecycleApi.fetchPlans(params);
      if (!res.success || !res.data) {
        throw new ManagerMembershipLifecycleDomainError(res.message || fallback, {
          statusCode: res.success ? undefined : res.statusCode,
          errorCode: res.success ? undefined : res.errorCode,
          validationErrors: res.success ? undefined : res.validationErrors,
        });
      }
      return res.data;
    },
    staleTime: PLANS_STALE_TIME_MS,
    gcTime: PLANS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameMembershipLifecycleScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}
