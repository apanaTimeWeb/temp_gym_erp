// DATA FLOW: Feature API/Query → module query hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import {
  isSameMaintenanceScope,
  ManagerMaintenanceRequestsQueryKeys,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';
import { ManagerMaintenanceRequestsDomainError } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsDomainError';

const MAINTENANCE_STALE_TIME_MS = 60_000;
const MAINTENANCE_GC_TIME_MS = 300_000;

/**
 * @description Coordinates tenant-, branch-, and user-scoped maintenance ticket queries through ManagerMaintenanceRequestsApi.
 * @dependencies Uses ManagerMaintenanceRequestsApi, ManagerMaintenanceRequestsQueryKeys, usePermissions(), and ManagerMaintenanceRequestsDomainError.
 * @edge-case Throws ManagerMaintenanceRequestsDomainError on !response.success and prevents cross-scope placeholder flashes on tenant/branch/user switch.
 */
export function useManagerMaintenanceRequestsTickets() {
  const t = useTranslations('MANAGER_MAINTENANCE_REQUESTS');
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
  const loadFallback = t('ERROR_LOAD_FALLBACK');

  return useQuery({
    queryKey: ManagerMaintenanceRequestsQueryKeys.lists(scope),
    queryFn: async () => {
      const response = await ManagerMaintenanceRequestsApi.fetchMaintenanceIssues();
      if (!response.success) {
        throw new ManagerMaintenanceRequestsDomainError(response.message || loadFallback, {
          statusCode: response.statusCode,
          errorCode: response.errorCode,
          validationErrors: response.validationErrors,
        });
      }
      return response.data;
    },
    staleTime: MAINTENANCE_STALE_TIME_MS,
    gcTime: MAINTENANCE_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameMaintenanceScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}
