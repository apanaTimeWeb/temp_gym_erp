// DATA FLOW: Module API → TanStack Query v5 scoped by tenant/branch/user → payroll calculation UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';
import { ManagerPayrollAndLedgerDomainError } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerDomainError';

const ATTENDANCE_STALE_TIME_MS = 60_000;
const ATTENDANCE_GC_TIME_MS = 300_000;

/**
 * @description Loads read-only attendance history for payroll calculation through the scoped API boundary.
 */
export function useManagerStaffPayrollAndAttendanceStaffAttendanceQuery(staffId: string, month: string) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

  return useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.staffAttendance(staffId, month, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchStaffAttendance(staffId, month);
      if (!response.success) {
        throw new ManagerPayrollAndLedgerDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    enabled: Boolean(staffId && month),
    staleTime: ATTENDANCE_STALE_TIME_MS,
    gcTime: ATTENDANCE_GC_TIME_MS,
  });
}
