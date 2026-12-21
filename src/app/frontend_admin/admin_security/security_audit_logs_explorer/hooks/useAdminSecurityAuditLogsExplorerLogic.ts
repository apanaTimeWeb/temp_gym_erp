"use client";
// RESPONSIBILITY: Orchestrates Audit Logs server state, shareable filters, detail loading, and CSV export.
// DATA FLOW: module API / client state → useAdminAuditLogsLogic → consuming Admin feature component.

import {
  ADMIN_AUDIT_LOGS_QUERY_KEYS,
  isSameAuditLogsTenantScope,
  type AdminSecurityAuditLogsExplorerTenantScope,
} from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/constants/AdminSecurityAuditLogsExplorerQueryKeys';
import { useCallback, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { useAdminAuditLogsStore } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/state/useAdminSecurityAuditLogsExplorerStore';
import { AdminAuditLogsApi } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/api/admin_security_audit_logs_explorer_api';
import { useAdminNavigationLayoutUrlQuerySync } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/hooks/useAdminSecurityAuditLogsExplorerUrlQuerySync';
import { normalizeAdminSecurityAuditLogsExplorerUrlPage } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerUrlPage';
import { AUDIT_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/constants/AdminSecurityAuditLogsExplorerConstants';
import { useAdminAuditLogsMutations } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/hooks/useAdminSecurityAuditLogsExplorerMutations';

/** @description useAdminAuditLogsLogic: Orchestrates Audit Logs server state, shareable filters, detail loading, and CSV export. @dependencies Consumes AdminAuditLogsQueryKeys, useAdminAuditLogsStore, AdminAuditLogsApi, useAdminNavigationLayoutUrlQuerySync, AdminAuditLogsConstants, useAdminAuditLogsMutations. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminAuditLogsLogic() {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSecurityAuditLogsExplorerTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: undefined, role: user?.role, userId: user?.id ?? user?.email }),
    [user?.tenantId, user?.role, user?.id, user?.email],
  );
  const {
    actorFilter, actionFilter, entityFilter, dateFrom, dateTo, currentPage, selectedLogId,
    setActorFilter, setActionFilter, setEntityFilter, setDateFrom, setDateTo, setCurrentPage, setSelectedLogId,
  } = useAdminAuditLogsStore();
  const queryClient = useQueryClient();

  useAdminNavigationLayoutUrlQuerySync([
    { key: 'actor', value: actorFilter, defaultValue: 'all', setValue: (val) => setActorFilter(val as string) },
    { key: 'action', value: actionFilter, defaultValue: 'all', setValue: (val) => setActionFilter(val as string) },
    { key: 'entity', value: entityFilter, defaultValue: 'all', setValue: (val) => setEntityFilter(val as string) },
    { key: 'from', value: dateFrom, defaultValue: '', setValue: (val) => setDateFrom(val as string) },
    { key: 'to', value: dateTo, defaultValue: '', setValue: (val) => setDateTo(val as string) },
    { key: 'page', value: currentPage, defaultValue: 1, setValue: (value) => setCurrentPage(normalizeAdminSecurityAuditLogsExplorerUrlPage(value)) },
  ]);

  const queryParams = useMemo(() => ({
    page: currentPage,
    limit: AUDIT_ITEMS_PER_PAGE,
    actor: actorFilter === 'all' ? undefined : actorFilter,
    action: actionFilter === 'all' ? undefined : actionFilter,
    from: dateFrom || undefined,
    to: dateTo || undefined,
    entityType: entityFilter === 'all' ? undefined : entityFilter,
  }), [actionFilter, actorFilter, currentPage, dateFrom, dateTo, entityFilter]);

  const logsQuery = useQuery({
    queryKey: ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedKey(tenantScope, 'list', queryParams),
    queryFn: () => AdminAuditLogsApi.fetchAuditLogs(queryParams),
    placeholderData: (previousData, previousQuery) =>
      isSameAuditLogsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
  const kpiQuery = useQuery({
    queryKey: ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedKey(tenantScope, 'kpis'),
    queryFn: () => AdminAuditLogsApi.fetchAuditKPIs(),
    staleTime: 300_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
  const actorsQuery = useQuery({
    queryKey: ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedKey(tenantScope, 'actors'),
    queryFn: () => AdminAuditLogsApi.fetchActors(),
    staleTime: 300_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
  const detailQuery = useQuery({
    queryKey: ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedKey(tenantScope, 'detail', selectedLogId),
    queryFn: () => AdminAuditLogsApi.fetchAuditLogById(selectedLogId as string),
    enabled: Boolean(selectedLogId),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });

  const { exportMutation } = useAdminAuditLogsMutations();

  const openDetail = useCallback((id: string) => setSelectedLogId(id), [setSelectedLogId]);
  const closeDetail = useCallback(() => setSelectedLogId(null), [setSelectedLogId]);

  const totalItems = logsQuery.data?.meta?.total ?? logsQuery.data?.data?.length ?? 0;
  const availablePages = Math.max(1, Math.ceil(totalItems / AUDIT_ITEMS_PER_PAGE));

  useEffect(() => {
    if (logsQuery.isSuccess && !logsQuery.isFetching && !logsQuery.isPlaceholderData && currentPage > availablePages) {
      setCurrentPage(availablePages);
    }
  }, [availablePages, logsQuery.isFetching, logsQuery.isPlaceholderData, logsQuery.isSuccess, currentPage, setCurrentPage]);

  return {
    logs: logsQuery.data?.data ?? [],
    actors: actorsQuery.data?.data?.actors ?? [],
    kpis: kpiQuery.data?.data ?? null,
    status: logsQuery.status,
    listError: logsQuery.error,
    retryList: () => logsQuery.refetch(),
    kpiStatus: kpiQuery.status,
    kpiError: kpiQuery.error,
    retryKpis: () => kpiQuery.refetch(),
    actorsStatus: actorsQuery.status,
    actorsError: actorsQuery.error,
    retryActors: () => actorsQuery.refetch(),
    detailStatus: detailQuery.status,
    detail: detailQuery.data?.data ?? null,
    // The drawer renders its localized detailFailed fallback, never a raw backend message.
    detailError: null,
    retryDetail: detailQuery.refetch,
    selectedLogId,
    openDetail,
    closeDetail,
    actorFilter,
    setActorFilter,
    actionFilter,
    setActionFilter,
    entityFilter,
    setEntityFilter,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    currentPage,
    setCurrentPage,
    totalItems,
    totalPages: availablePages,
    isExporting: exportMutation.isPending,
    exportAuditLogs: () => exportMutation.mutate({ actor: queryParams.actor, action: queryParams.action, from: queryParams.from, to: queryParams.to, entityType: queryParams.entityType }),
    invalidateLogs: () => queryClient.invalidateQueries({ queryKey: ADMIN_AUDIT_LOGS_QUERY_KEYS.scopedKey(tenantScope, 'list') }),
  };
}
