// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';

const ATTENDANCE_STALE_TIME_MS = 60_000;
const ATTENDANCE_GC_TIME_MS = 300_000;

/**
 * @description Loads attendance history for payroll calculation through the typed tenant-scoped API boundary.
 * @edge-case Throws ManagerInfrastructureDomainError on failed responses.
 */
export function useManagerStaffPayrollAndAttendanceStaffAttendanceQuery(staffId: string, month: string) {
  const user = getUser();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }), [user?.tenantId, user?.id]);

  return useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.staffAttendance(staffId, month, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchStaffAttendance(staffId, month);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response;
    },
    enabled: Boolean(staffId && month),
    staleTime: ATTENDANCE_STALE_TIME_MS,
    gcTime: ATTENDANCE_GC_TIME_MS,
  });
}
