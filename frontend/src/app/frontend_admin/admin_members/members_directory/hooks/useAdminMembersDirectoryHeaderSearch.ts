"use client";
// RESPONSIBILITY: Provides debounced Admin header member search through the existing Admin Members API client.
// DATA FLOW: Header input → useAdminMembersHeaderSearch → AdminMembersApi → TanStack Query → AdminHeaderSearch

/**
 * @description useAdminMembersHeaderSearch derives the debounced member search presentation state used by the members header search control.
 * @dependencies Consumes only the owning module form/schema/mutation contract.
 * @edge-case Preserves validation, cancel, and failed-submit recovery without leaking business state.
 */
import { ADMIN_MEMBERS_QUERY_KEYS } from '@/app/frontend_admin/admin_members/members_directory/constants/AdminMembersDirectoryQueryKeys';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { useAdminMembersDebounce } from '@/app/frontend_admin/admin_members/members_directory/hooks/useAdminMembersDirectoryDebounce';
import { AdminMembersApi } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_api';
import type { AdminMember } from '@/app/frontend_admin/admin_members/members_directory/types/AdminMembersDirectoryTypes';

/** Coordinates MembersHeaderSearch state, data flow, and feature behavior. */
export function useAdminMembersHeaderSearch(search: string) {
  const { user } = usePermissions();
  const debouncedSearch = useAdminMembersDebounce(search, 300);
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: 'all', role: user?.role }),
    [user?.tenantId, user?.role],
  );
  return useQuery<AdminMember[]>({
    queryKey: ADMIN_MEMBERS_QUERY_KEYS.scopedKey(tenantScope, 'header-search', 'members', debouncedSearch),
    queryFn: async () => {
      const response = await AdminMembersApi.fetchMembers({ search: debouncedSearch, page: 1, limit: 5 });
      return response.data ?? [];
    },
    enabled: debouncedSearch.trim().length > 0,
    staleTime: 30_000,
  });
}
