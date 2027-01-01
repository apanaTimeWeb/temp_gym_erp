"use client";
// RESPONSIBILITY: Owns server-state queries for branch list and branch detail.
// DATA FLOW: UI range state → Admin Branches API → module-owned MSW transport → TanStack Query.

import { useMemo } from 'react';
import { ADMIN_BRANCHES_QUERY_KEYS, isSameBranchesTenantScope } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryQueryKeys';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminBranchesApi } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/api/admin_gyms_branches_directory_api';
import type { AdminBranchesTimeRange } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTimeRangeTypes';
/** @description useAdminBranchesQueries: Owns server-state queries for branch list and branch detail. @dependencies Consumes AdminBranchesQueryKeys, AdminBranchesApi, AdminBranchesTimeRangeTypes. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export const useAdminBranchesQueries = (params: { timeRange: AdminBranchesTimeRange; startDate: string; endDate: string }) => {
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, role: user?.role, userId: user?.id }),
    [user?.tenantId, user?.role, user?.id],
  );

  const listQuery = useQuery({
    queryKey: ADMIN_BRANCHES_QUERY_KEYS.scopedKey(tenantScope, 'list', params),
    queryFn: () => AdminBranchesApi.fetchBranches({ range: params.timeRange, startDate: params.startDate, endDate: params.endDate }),
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData, previousQuery) =>
      isSameBranchesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  return listQuery;
};
