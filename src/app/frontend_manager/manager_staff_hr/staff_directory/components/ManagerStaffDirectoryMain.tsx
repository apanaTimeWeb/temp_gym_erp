// RESPONSIBILITY: Composes the Staff Directory page and provides one shared orchestration instance to its table and modal surfaces.
'use client';

import { useTranslations } from 'next-intl';

import ManagerStaffDirectoryStaffTable from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryStaffTable';
import ManagerStaffDirectoryStaffModal from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryStaffModal';
import ManagerStaffDirectoryStaffProfileModal from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryStaffProfileModal';
import ManagerStaffDirectoryLocalToast from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryLocalToast';
import { HR_ROLE_FILTER_OPTIONS } from '@/app/frontend_manager/manager_staff_hr/staff_directory/constants/manager_staff_payroll_and_attendance_shared.constants';
import { ManagerStaffDirectoryProvider } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';
import { useManagerStaffPayrollAndAttendanceLogic } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryLogic';

export default function StaffDirectoryMain() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const directory = useManagerStaffPayrollAndAttendanceLogic();
  const roleOptions = HR_ROLE_FILTER_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <ManagerStaffDirectoryProvider value={directory}>
      <section className="min-h-full space-y-5 p-4 sm:p-6">
        <div className="relative overflow-hidden rounded-2xl border border-indigo-500/35 bg-card dark:bg-gradient-to-br dark:from-[#161B36] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#6366F1] via-[#38BDF8] to-transparent" />
          <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_HR_WORKSPACE')}</h1>
          <button
            type="button"
            onClick={directory.openAdd}
            className="relative inline-flex min-h-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#FF5A1F] to-[#F97316] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 shadow-[0_4px_14px_rgba(255,90,31,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer w-full sm:w-auto shrink-0"
            data-testid="manager_hr-staff-directory-add-staff"
          >
            {t('TEXT_HR_ADD_STAFF')}
          </button>
        </div>

        <div className="grid gap-3 rounded-2xl border border-border dark:border-indigo-500/25 bg-card dark:bg-gradient-to-r dark:from-[#121B2F] dark:via-[#151D30] dark:to-[#101726] p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.45fr)]">
          <div>
            <label
              htmlFor="manager-hr-staff-directory-search"
              className="mb-1.5 block text-xs font-semibold text-text-secondary"
            >
              {t('COPY_SEARCH_STAFF_2')}
            </label>
            <input
              id="manager-hr-staff-directory-search"
              type="search"
              value={directory.search}
              onChange={(event) => directory.setSearch(event.target.value)}
              placeholder={t('COPY_SEARCH_STAFF_1')}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_hr-staff-directory-search"
            />
          </div>

          <div>
            <label
              htmlFor="manager-hr-staff-directory-role-filter"
              className="mb-1.5 block text-xs font-semibold text-text-secondary"
            >
              {t('COPY_FILTER_ROLE')}
            </label>
            <select
              id="manager-hr-staff-directory-role-filter"
              value={directory.roleFilter}
              onChange={(event) => directory.setRoleFilter(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="manager_hr-staff-directory-role-filter"
            >
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        <ManagerStaffDirectoryLocalToast
          toast={directory.toast}
          onClose={directory.hideToast}
          dismissLabel={t('COPY_CANCEL_1')}
        />

        <ManagerStaffDirectoryStaffTable />
        <ManagerStaffDirectoryStaffModal />
        <ManagerStaffDirectoryStaffProfileModal />
      </section>
    </ManagerStaffDirectoryProvider>
  );
}
