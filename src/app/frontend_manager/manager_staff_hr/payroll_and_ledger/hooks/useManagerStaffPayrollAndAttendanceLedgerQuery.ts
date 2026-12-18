// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';

const LEDGER_STALE_TIME_MS = 60_000;
const LEDGER_GC_TIME_MS = 300_000;

/**
 * @description Loads the selected staff ledger through the tenant/user-scoped Manager HR API contract.
 * @edge-case Throws ManagerInfrastructureDomainError when the backend response fails.
 */
export function useManagerStaffPayrollAndAttendanceLedgerQuery(staffId: string) {
  const user = getUser();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }), [user?.tenantId, user?.id]);

  return useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.ledger(staffId, undefined, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchLedger(staffId);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response;
    },
    enabled: Boolean(staffId),
    staleTime: LEDGER_STALE_TIME_MS,
    gcTime: LEDGER_GC_TIME_MS,
  });
}
