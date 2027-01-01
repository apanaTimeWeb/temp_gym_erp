// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';
import { ManagerGrievanceResolutionDomainError } from '@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionDomainError';

const GRIEVANCE_STALE_TIME_MS = 60_000;
const GRIEVANCE_GC_TIME_MS = 300_000;

function isSameScope(previousKey: readonly unknown[] | undefined, nextScope: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < nextScope.length) return false;
  return nextScope.every((segment, index) => Object.is(previousKey[index], segment));
}

/**
 * @description Coordinates tenant-, branch-, and user-scoped grievance ticket queries via ManagerGrievanceResolutionApi.
 * @dependencies Uses ManagerGrievanceResolutionApi, ManagerGrievanceResolutionQueryKeys, usePermissions(), and ManagerGrievanceResolutionDomainError.
 * @edge-case Scope-guards placeholderData and throws ManagerGrievanceResolutionDomainError on !response.success so real failures surface clearly.
 */
export function useManagerGrievanceResolutionTickets() {
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
  const scopedPrefix = ManagerGrievanceResolutionQueryKeys.scopedAll(scope);

  return useQuery({
    queryKey: ManagerGrievanceResolutionQueryKeys.lists(scope),
    queryFn: async () => {
      const response = await ManagerGrievanceResolutionApi.fetchGrievanceTickets();
      if (!response.success) {
        throw new ManagerGrievanceResolutionDomainError(
          response.message || 'Unable to load grievances',
          response.validationErrors,
          response.statusCode,
        );
      }
      return response.data ?? [];
    },
    staleTime: GRIEVANCE_STALE_TIME_MS,
    gcTime: GRIEVANCE_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameScope(previousQuery?.queryKey, scopedPrefix) ? previousData : undefined,
  });
}
