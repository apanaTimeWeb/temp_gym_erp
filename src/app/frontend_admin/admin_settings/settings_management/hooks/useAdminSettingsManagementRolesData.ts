"use client";
// RESPONSIBILITY: Fetches the live role-permission reference for the Settings Roles view without cross-module business imports.
// DATA FLOW: AdminSettingsRolesApi → TanStack Query → AdminSettingsRoles.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SETTINGS_QUERY_KEYS,
  type AdminSettingsManagementTenantScope,
} from '@/app/frontend_admin/admin_settings/settings_management/constants/AdminSettingsManagementQueryKeys';
import { AdminSettingsRolesApi } from '@/app/frontend_admin/admin_settings/settings_management/api/admin_settings_management_roles_api';

/** @description useAdminSettingsRolesData: Fetches the live role-permission reference for the Settings Roles view without cross-module business imports. @dependencies Consumes AdminSettingsQueryKeys, AdminSettingsRolesApi. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminSettingsRolesData() {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSettingsManagementTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: undefined, role: user?.role, userId: user?.id ?? user?.email }),
    [user?.tenantId, user?.role, user?.id, user?.email],
  );

  const query = useQuery({
    queryKey: ADMIN_SETTINGS_QUERY_KEYS.scopedKey(tenantScope, 'roles-permissions'),
    queryFn: AdminSettingsRolesApi.fetchRolePermissionReference,
    staleTime: 300_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
  return { roles: query.data?.data?.roleDefaults ?? [], status: query.status, retry: query.refetch };
}
