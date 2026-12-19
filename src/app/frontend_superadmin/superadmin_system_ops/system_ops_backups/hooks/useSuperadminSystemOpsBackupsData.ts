'use client';
// DATA FLOW: backups API -> useSuperadminSystemOpsBackupsData -> TanStack Query cache -> Superadmin backups UI
// RESPONSIBILITY: Retrieves authoritative backup data and server pagination metadata.

import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import * as backupsApi from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/api/superadmin_system_ops_backups.api';
import { SUPERADMIN_BACKUPS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/api/superadmin_system_ops_backups.query_keys';
import { createSuperadminSystemOpsBackupsFormApiError } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormApiErrors';

import type { BackupRecord } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/types/superadmin_system_ops_backups.types';

/**
 * @description Retrieves authoritative backup data and server pagination metadata.
 * @dependencies Keeps server state in TanStack Query scoped to the active session identity.
 * @edge-case Propagates real backend failures through createSuperadminSystemOpsBackupsFormApiError without silent fallback arrays.
 */
export function useSuperadminSystemOpsBackupsData(params?: Record<string, string>) {
  const { user } = usePermissions();
  const cacheScope = { userId: user?.id, role: user?.role, tenantId: user?.tenantId };
  const query = useQuery({
    queryKey: SUPERADMIN_BACKUPS_QUERY_KEYS.scopedList(cacheScope, params ?? {}),
    queryFn: async () => {
      const res = await backupsApi.fetchBackups(params);
      if (!res.success || !res.data) throw createSuperadminSystemOpsBackupsFormApiError(res);
      return res;
    },
  });
  return {
    data: query.data?.data as BackupRecord[] | undefined,
    total: query.data?.meta?.total ?? query.data?.data?.length ?? 0,
    totalPages: query.data?.meta?.totalPages ?? 1,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
