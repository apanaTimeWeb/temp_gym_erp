// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';

/** Loads available diet-plan snapshots only while the assignment panel is open. */
export function useManagerMembersDirectoryDietPlansQuery(enabled: boolean) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerMembersDirectoryQueryKeys.dietPlans(scope),
    queryFn: () => ManagerMembersDirectoryApi.fetchMemberDietPlans(),
    enabled,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
