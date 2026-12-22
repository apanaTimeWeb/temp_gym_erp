"use client";
// RESPONSIBILITY: Provides minimal branch options to the Admin members UI without cross-module imports.
// DATA FLOW: AdminMembersBranchReferenceApi → TanStack Query → Admin members component.

import { ADMIN_MEMBERS_QUERY_KEYS, isSameMembersTenantScope } from '@/app/frontend_admin/admin_members/members_directory/constants/AdminMembersDirectoryQueryKeys';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminMembersBranchReferenceApi } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_branch_reference_api';
/** @description useAdminMembersBranchReference: Provides minimal branch options to the Admin members UI without cross-module imports. @dependencies Consumes AdminMembersQueryKeys, AdminMembersBranchReferenceApi. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminMembersBranchReference() {
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: 'all', role: user?.role, userId: user?.id }),
    [user?.tenantId, user?.role, user?.id],
  );
  return useQuery({
    queryKey: ADMIN_MEMBERS_QUERY_KEYS.scopedKey(tenantScope, 'branch-reference'),
    queryFn: async () => {
      const response = await AdminMembersBranchReferenceApi.fetchMemberBranchReferences();
      if (!response.data?.items) throw new Error('Branch reference response is missing items');
      return response.data.items;
    },
    staleTime: 300000,
    placeholderData: (previousData, previousQuery) =>
      isSameMembersTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });
}
