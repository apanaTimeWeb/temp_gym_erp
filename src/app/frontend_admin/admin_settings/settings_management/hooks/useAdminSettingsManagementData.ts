"use client";
// RESPONSIBILITY: Owns the Admin Settings server-state query and exposes only query results to the Settings view layer.
// DATA FLOW: Settings URL tab → TanStack Query → AdminSettingsApi → typed validated settings response → AdminSettingsContent.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SETTINGS_QUERY_KEYS,
  type AdminSettingsManagementTenantScope,
} from '@/app/frontend_admin/admin_settings/settings_management/constants/AdminSettingsManagementQueryKeys';
import { AdminSettingsApi } from '@/app/frontend_admin/admin_settings/settings_management/api/admin_settings_management_api';

/** @description useAdminSettingsData: Owns the Admin Settings server-state query and exposes only query results to the Settings view layer. @dependencies Consumes AdminSettingsQueryKeys, AdminSettingsApi. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminSettingsData() {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSettingsManagementTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: undefined, role: user?.role, userId: user?.id ?? user?.email }),
    [user?.tenantId, user?.role, user?.id, user?.email],
  );

  return useQuery({
    queryKey: ADMIN_SETTINGS_QUERY_KEYS.scopedKey(tenantScope, 'settings'),
    queryFn: AdminSettingsApi.fetchSettings,
    staleTime: 300_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
}
