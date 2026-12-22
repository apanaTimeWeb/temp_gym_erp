// DATA FLOW: Directory URL state + local modal state → staff-only queries/mutations → directory UI.
'use client';

import { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import { useManagerStaffDirectoryDebounce } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryDebounce';
import { useManagerStaffPayrollAndAttendanceQueries } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryQueries';
import { useManagerStaffPayrollAndAttendanceStaffMutations } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryStaffMutations';
import { useManagerStaffPayrollAndAttendanceUIState } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import type { HrInitialData, Staff } from '@/app/frontend_manager/manager_staff_hr/staff_directory/types/manager_staff_hr_staff_directory.types';
import { ManagerStaffDirectoryDomainError } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryDomainError';
import { getManagerStaffDirectoryErrorMessage } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryErrorMessage';
import { downloadManagerStaffPayrollAndAttendanceStaffCsv } from '@/app/frontend_manager/manager_staff_hr/staff_directory/utils/ManagerStaffDirectoryExportUtils';

const STAFF_SEARCH_DEBOUNCE_MS = 300;

/**
 * @description Coordinates staff-directory URL filters, local modal/profile state, staff queries, mutations, and CSV export.
 */
export function useManagerStaffPayrollAndAttendanceLogic(initialData?: HrInitialData | null) {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const search = params.get('search') || '';
  const roleFilter = params.get('role') || 'All';
  const currentPage = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1);
  const debouncedSearch = useManagerStaffDirectoryDebounce(search, STAFF_SEARCH_DEBOUNCE_MS);

  const setParam = useCallback((key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [params, pathname, router]);

  const clearFilters = useCallback(() => {
    const next = new URLSearchParams(params.toString());
    next.delete('search');
    next.delete('role');
    next.set('page', '1');
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [params, pathname, router]);

  const setSearch = useCallback((v: string) => setParam('search', v || null), [setParam]);
  const setRoleFilter = useCallback((v: string) => setParam('role', v === 'All' ? null : v), [setParam]);
  const setCurrentPage = useCallback((v: number) => setParam('page', String(Math.max(1, v))), [setParam]);

  const ui = useManagerStaffPayrollAndAttendanceUIState();
  const { showToast } = ui;
  const queries = useManagerStaffPayrollAndAttendanceQueries(
    { search: debouncedSearch, role: roleFilter, month: '', page: currentPage, limit: MANAGER_ITEMS_PER_PAGE },
    initialData,
  );
  const mutations = useManagerStaffPayrollAndAttendanceStaffMutations(queries.staff, ui.editId, ui.setShowModal, ui.setSaving, showToast);
  const [isExporting, setIsExporting] = useState(false);
  const error = useMemo(
    () => (queries.error ? getManagerStaffDirectoryErrorMessage(queries.error, t('TEXT_GENERIC_ERROR')) : ''),
    [queries.error, t],
  );

  const exportStaff = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const firstPage = await ManagerStaffPayrollAndAttendanceApi.fetchStaff({
        search: debouncedSearch,
        role: roleFilter,
        page: '1',
        limit: String(MANAGER_ITEMS_PER_PAGE),
      });
      if (!firstPage.success) throw new ManagerStaffDirectoryDomainError(firstPage.message || t('TEXT_GENERIC_ERROR'), firstPage.statusCode, firstPage.errorCode);
      const allStaff: Staff[] = [...firstPage.data.staff];
      const total = firstPage.data.total;
      const totalPages = Math.ceil(total / MANAGER_ITEMS_PER_PAGE);
      for (let page = 2; page <= totalPages; page += 1) {
        const response = await ManagerStaffPayrollAndAttendanceApi.fetchStaff({
          search: debouncedSearch,
          role: roleFilter,
          page: String(page),
          limit: String(MANAGER_ITEMS_PER_PAGE),
        });
        if (!response.success) throw new ManagerStaffDirectoryDomainError(response.message || t('TEXT_GENERIC_ERROR'), response.statusCode, response.errorCode);
        allStaff.push(...response.data.staff);
      }
      if (allStaff.length < total) throw new ManagerStaffDirectoryDomainError(t('TEXT_STAFF_EXPORT_INCOMPLETE'));
      downloadManagerStaffPayrollAndAttendanceStaffCsv(allStaff);
    } catch (exportError) {
      showToast(getManagerStaffDirectoryErrorMessage(exportError, t('TEXT_GENERIC_ERROR')), 'error');
    } finally {
      setIsExporting(false);
    }
  }, [debouncedSearch, isExporting, roleFilter, showToast, t]);

  const hasActiveFilters = Boolean(debouncedSearch || roleFilter !== 'All');
  return {
    staff: queries.staff,
    totalStaff: queries.totalStaff,
    isPending: queries.isPending,
    isFetching: queries.isFetching,
    isExporting,
    isError: queries.isError,
    error,
    toast: ui.toast,
    showToast: ui.showToast,
    hideToast: ui.hideToast,
    loadAll: queries.loadAll,
    search,
    debouncedSearch,
    setSearch,
    roleFilter,
    setRoleFilter,
    hasActiveFilters,
    clearFilters,
    currentPage,
    setCurrentPage,
    showModal: ui.showModal,
    setShowModal: ui.setShowModal,
    editId: ui.editId,
    editData: ui.editData,
    viewProfileData: ui.viewProfileData,
    setViewProfileData: ui.setViewProfileData,
    saving: ui.saving,
    openAdd: ui.openAdd,
    openEdit: ui.openEdit,
    saveStaff: mutations.saveStaff,
    deleteStaff: mutations.deleteStaff,
    toggleStaffStatus: mutations.toggleStaffStatus,
    clearSaveIntentKey: mutations.clearSaveIntentKey,
    exportStaff,
  };
}
