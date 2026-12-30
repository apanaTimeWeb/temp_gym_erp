"use client";
// RESPONSIBILITY: Provides live tenant-scoped branch options for Admin blacklist filter dropdown and modal checkboxes.
// DATA FLOW: AdminBlacklistBranchReferenceApi → TanStack Query → Toolbar / Modal.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_BLACKLIST_QUERY_KEYS, isSameBlacklistTenantScope } from '@/app/frontend_admin/admin_members/members_blacklist_management/constants/AdminMembersBlacklistManagementQueryKeys';
import { AdminBlacklistBranchReferenceApi } from '@/app/frontend_admin/admin_members/members_blacklist_management/api/admin_members_blacklist_management_branch_reference_api';

/** Queries real tenant branches so blacklist filters and branch-specific bans never rely on static mock UUIDs. */
export function useAdminBlacklistBranchReference() {
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: 'all', role: user?.role, userId: user?.id }),
    [user?.tenantId, user?.role, user?.id],
  );
  return useQuery({
    queryKey: ADMIN_BLACKLIST_QUERY_KEYS.scopedKey(tenantScope, 'branch-reference'),
    queryFn: async () => {
      const response = await AdminBlacklistBranchReferenceApi.fetchBranchReferences();
      return response.data.items;
    },
    staleTime: 300000,
    placeholderData: (previousData, previousQuery) =>
      isSameBlacklistTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });
}
