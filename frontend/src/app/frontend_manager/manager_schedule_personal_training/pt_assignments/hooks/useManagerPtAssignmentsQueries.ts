// DATA FLOW: Module API → TanStack Query v5 scoped by tenant/branch/user → consuming module-owned UI.
'use client';

import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import {
  isSamePtScope,
  ManagerPtAssignmentsQueryKeys,
} from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';
import { ManagerPtAssignmentsDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsDomainError';

const PT_QUERY_STALE_TIME_MS = 60_000;
const PT_QUERY_GC_TIME_MS = 300_000;

/**
 * @description Owns all Manager PT TanStack Query server-state reads and their tenant/branch/user-scoped query keys.
 * @dependencies Uses ManagerPtAssignmentsApi, ManagerPtAssignmentsQueryKeys, usePermissions, and ManagerPtAssignmentsDomainError only.
 * @edge-case Guards keep-previous-data placeholder retention strictly within the same tenant/branch/user scope to prevent cross-tenant leakage.
 */
export function useManagerPtAssignmentsQueries(currentPage: number, limit: number, debouncedSearch: string) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const assignmentParams = useMemo(() => {
    const params: Record<string, string> = { page: String(currentPage), limit: String(limit) };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    return params;
  }, [currentPage, limit, debouncedSearch]);
  const kpisQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchPtDashboardKpis();
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const workloadQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.workload(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchWorkload();
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const packagesQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.packages(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchPackages();
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const assignmentsQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.assignments(assignmentParams, scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchAssignments(assignmentParams);
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (!Array.isArray(prevKey) || prevKey.length < 4) return undefined;
      const prevScope = {
        tenantId: typeof prevKey[1] === 'string' ? prevKey[1] : null,
        branchId: typeof prevKey[2] === 'string' ? prevKey[2] : null,
        userId: typeof prevKey[3] === 'string' ? prevKey[3] : null,
      };
      return isSamePtScope(prevScope, scope) ? previousData : undefined;
    },
  });
  const refetchAll = useCallback(async () => {
    await Promise.all([kpisQuery.refetch(), workloadQuery.refetch(), packagesQuery.refetch(), assignmentsQuery.refetch()]);
  }, [kpisQuery, workloadQuery, packagesQuery, assignmentsQuery]);
  return { kpisQuery, workloadQuery, packagesQuery, assignmentsQuery, assignmentParams, refetchAll };
}
