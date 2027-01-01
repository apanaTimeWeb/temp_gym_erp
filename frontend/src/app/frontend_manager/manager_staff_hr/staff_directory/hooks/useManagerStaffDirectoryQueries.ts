// DATA FLOW: Directory URL state → staff list API (tenant/branch/user scoped) → local directory table.
'use client';

import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import {
  isSameStaffDirectoryScope,
  ManagerStaffPayrollAndAttendanceQueryKeys,
} from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.query_keys';
import type { HrInitialData } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';
import { ManagerStaffDirectoryDomainError } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryDomainError';

const STAFF_DIRECTORY_STALE_TIME_MS = 60_000;
const STAFF_DIRECTORY_GC_TIME_MS = 300_000;

/**
 * @description Fetches the staff directory scoped by tenant, branch, and user with guarded placeholder retention.
 */
export function useManagerStaffPayrollAndAttendanceQueries(
  params: { search: string; role: string; month: string; page: number; limit: number },
  initialData?: HrInitialData | null,
) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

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
        throw new ManagerStaffDirectoryDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    initialData: initialData
      ? {
          staff: initialData.staff,
          total: initialData.total ?? initialData.staff.length,
        }
      : undefined,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      if (!Array.isArray(prevKey) || prevKey.length < 4) return undefined;
      const prevScope = {
        tenantId: typeof prevKey[1] === 'string' ? prevKey[1] : null,
        branchId: typeof prevKey[2] === 'string' ? prevKey[2] : null,
        userId: typeof prevKey[3] === 'string' ? prevKey[3] : null,
      };
      return isSameStaffDirectoryScope(prevScope, scope) ? previousData : undefined;
    },
    staleTime: STAFF_DIRECTORY_STALE_TIME_MS,
    gcTime: STAFF_DIRECTORY_GC_TIME_MS,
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
