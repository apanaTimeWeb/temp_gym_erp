// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';

/** Loads available workout-plan snapshots only while the assignment panel is open. */
export function useManagerMembersDirectoryWorkoutPlansQuery(enabled: boolean) {
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerMembersDirectoryQueryKeys.workoutPlans(scope),
    queryFn: () => ManagerMembersDirectoryApi.fetchMemberWorkouts(),
    enabled,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
