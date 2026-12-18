// DATA FLOW: Directory URL state → staff list API → local directory table.
'use client';
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.query_keys';
import type { HrInitialData } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';
/**
 * @description Fetches the staff directory for the supplied search, role, month, pagination, and page-size filters.
 * @dependencies Uses the staff-directory API and query-key registry through TanStack Query; optional server data seeds the initial result.
 * @edge-case Propagates failed API envelopes via ManagerInfrastructureDomainError; scopes cache keys by active tenant and user.
 * @param params Directory query filters and pagination values.
 * @param initialData Optional server-provided staff records used as initial query data.
 * @returns Staff rows, total count, pending/error state, and a refetch command.
 * @cacheKey ManagerStaffPayrollAndAttendanceQueryKeys.staff(params, scope).
 */
export function useManagerStaffPayrollAndAttendanceQueries(
  params: { search: string; role: string; month: string; page: number; limit: number },
  initialData?: HrInitialData | null,
) {
  const user = getUser();
  const scope = {
    tenantId: user?.activeTenantId ?? user?.tenantId ?? null,
    userId: user?.id ?? null,
  };

  const query = useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.staff(params, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchStaff({
        search: params.search,
        role: params.role,
        page: String(params.page),
        limit: String(params.limit),
      });
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    initialData: initialData
      ? {
          staff: initialData.staff,
          total: initialData.total ?? initialData.staff.length,
        }
      : undefined,
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });

  const loadAll = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    staff: query.data?.staff ?? [],
    totalStaff: query.data?.total ?? 0,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    loadAll,
  };
}
