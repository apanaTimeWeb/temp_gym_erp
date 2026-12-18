// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';
import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import { ManagerPtAssignmentsQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';

const PT_QUERY_STALE_TIME_MS = 60_000;
const PT_QUERY_GC_TIME_MS = 300_000;

/**
 * @description Owns all Manager PT TanStack Query server-state reads and their tenant/user-scoped query keys.
 * @dependencies Uses ManagerPtAssignmentsApi, ManagerPtAssignmentsQueryKeys, getUser, and ManagerInfrastructureDomainError only; no UI state or mutation behavior.
 * @edge-case Preserves independent pending/error state for KPI, workload, package, and assignment queries.
 */
export function useManagerPtAssignmentsQueries(currentPage: number, limit: number, debouncedSearch: string) {
  const user = getUser();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }), [user?.tenantId, user?.id]);
  const assignmentParams = useMemo(() => ({ page: String(currentPage), limit: String(limit), search: debouncedSearch }), [currentPage, limit, debouncedSearch]);
  const kpisQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchPtDashboardKpis();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const workloadQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.workload(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchWorkload();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const packagesQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.packages(scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchPackages();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
  });
  const assignmentsQuery = useQuery({
    queryKey: ManagerPtAssignmentsQueryKeys.assignments(assignmentParams, scope),
    queryFn: async () => {
      const response = await ManagerPtAssignmentsApi.fetchAssignments(assignmentParams);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: PT_QUERY_STALE_TIME_MS,
    gcTime: PT_QUERY_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
  const refetchAll = useCallback(async () => {
    await Promise.all([kpisQuery.refetch(), workloadQuery.refetch(), packagesQuery.refetch(), assignmentsQuery.refetch()]);
  }, [kpisQuery, workloadQuery, packagesQuery, assignmentsQuery]);
  return { kpisQuery, workloadQuery, packagesQuery, assignmentsQuery, assignmentParams, refetchAll };
}
