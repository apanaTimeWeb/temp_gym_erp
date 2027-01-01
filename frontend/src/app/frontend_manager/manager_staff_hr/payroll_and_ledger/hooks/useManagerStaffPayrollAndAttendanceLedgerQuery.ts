// DATA FLOW: Module API → TanStack Query v5 scoped by tenant/branch/user → ledger UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.api';
import { ManagerStaffPayrollAndAttendanceQueryKeys } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';
import { ManagerPayrollAndLedgerDomainError } from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/utils/ManagerPayrollAndLedgerDomainError';

const LEDGER_STALE_TIME_MS = 60_000;
const LEDGER_GC_TIME_MS = 300_000;

/**
 * @description Loads the selected staff ledger through the tenant/branch/user-scoped Manager HR API contract.
 */
export function useManagerStaffPayrollAndAttendanceLedgerQuery(staffId: string) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

  return useQuery({
    queryKey: ManagerStaffPayrollAndAttendanceQueryKeys.ledger(staffId, undefined, scope),
    queryFn: async () => {
      const response = await ManagerStaffPayrollAndAttendanceApi.fetchLedger(staffId);
      if (!response.success) {
        throw new ManagerPayrollAndLedgerDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    enabled: Boolean(staffId),
    staleTime: LEDGER_STALE_TIME_MS,
    gcTime: LEDGER_GC_TIME_MS,
  });
}
