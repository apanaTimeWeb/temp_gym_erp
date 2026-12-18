// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';

import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';
import type { HrInitialData, HrSummary } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/types/manager_staff_hr_payroll_and_ledger.types';

const HR_STALE_TIME_MS = 60_000;
const HR_GC_TIME_MS = 300_000;

/**
 * @description Owns tenant/user-scoped TanStack Query server state for HR staff, payroll, and summary data.
 */
export function useManagerStaffPayrollAndAttendanceQueries(
  params: { search: string; role: string; month: string; page: number; limit: number },
  initialData?: HrInitialData | null,
) {
  const user = getUser();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }), [user?.tenantId, user?.id]);

  const staffParams = useMemo(() => ({ search: params.search, role: params.role, page: params.page, limit: params.limit }), [params.search, params.role, params.page, params.limit]);
  const payrollParams = useMemo(() => ({ search: params.search, month: params.month, page: params.page, limit: params.limit }), [params.search, params.month, params.page, params.limit]);

  const staffQuery = useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.staff(staffParams, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchStaff({
        search: params.search,
        role: params.role,
        page: String(params.page),
        limit: String(params.limit),
      });
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    initialData: initialData ? { staff: initialData.staff, total: initialData.staff.length } : undefined,
    staleTime: HR_STALE_TIME_MS,
    gcTime: HR_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });

  const payrollQuery = useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.payroll(payrollParams, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchPayrolls({
        search: params.search,
        month: params.month,
        page: String(params.page),
        limit: String(params.limit),
      });
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    initialData: initialData ? { payrolls: initialData.payrolls, total: initialData.payrolls.length } : undefined,
    staleTime: HR_STALE_TIME_MS,
    gcTime: HR_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });

  const summaryQuery = useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.summary(scope),
    queryFn: async (): Promise<HrSummary | null> => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchHrSummary();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    initialData: initialData?.summary ?? undefined,
    staleTime: HR_STALE_TIME_MS,
    gcTime: HR_GC_TIME_MS,
  });

  const loadAll = useCallback(async () => {
    await Promise.all([staffQuery.refetch(), payrollQuery.refetch(), summaryQuery.refetch()]);
  }, [payrollQuery, staffQuery, summaryQuery]);

  const error = staffQuery.error || payrollQuery.error || summaryQuery.error;

  return {
    staff: staffQuery.data?.staff ?? [],
    totalStaff: staffQuery.data?.total ?? 0,
    payrolls: payrollQuery.data?.payrolls ?? [],
    totalPayrolls: payrollQuery.data?.total ?? 0,
    summary: summaryQuery.data ?? null,
    loadAll,
    isPending: staffQuery.isPending || payrollQuery.isPending || summaryQuery.isPending,
    isFetching: staffQuery.isFetching || payrollQuery.isFetching || summaryQuery.isFetching,
    isError: staffQuery.isError || payrollQuery.isError || summaryQuery.isError,
    error,
  };
}
