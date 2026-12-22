// RESPONSIBILITY: Renders ManagerStaffPayrollAndAttendanceStaffTable's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { Download, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';


import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { STAFF_TABLE_HEADERS } from '@/app/frontend_manager/manager_staff_hr/staff_directory/constants/manager_staff_payroll_and_attendance_shared.constants';

import ManagerStaffDirectoryStaffTableContent from '@/app/frontend_manager/manager_staff_hr/staff_directory/components/ManagerStaffDirectoryStaffTableContent';
import { useManagerStaffDirectoryContext } from '@/app/frontend_manager/manager_staff_hr/staff_directory/hooks/useManagerStaffDirectoryUIState';

// Rule 71 FIX: toggleStaffStatus now uses useConfirm() modal before firing.
// Rule 48 FIX: Uses ManagerEmptyState component for empty state.


const STAFF_LOADING_ROWS = ['stf-row-1', 'stf-row-2', 'stf-row-3', 'stf-row-4', 'stf-row-5'] as const;
const STAFF_MOBILE_ROWS = ['stf-mob-1', 'stf-mob-2', 'stf-mob-3', 'stf-mob-4'] as const;

/** @description Renders the ManagerStaffDirectoryStaffTable component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (8 documented module/import dependencies).. @edge-case Preserves loading state, empty state, modal lifecycle, responsive behavior. */
export default function ManagerStaffDirectoryStaffTable() {
  const t = useTranslations('MANAGER_STAFF_PAYROLL_AND_ATTENDANCE');
  const staffTableHeaderKeys = [
    'TEXT_STAFF_FIELD_FULL_NAME',
    'COPY_ROLE_1',
    'COPY_STATUS_1',
    'COPY_PHONE_2',
    'COPY_SALARY',
    'COPY_ADVANCE_BALANCE_1',
    'COPY_JOIN_DATE_2',
  ] as const;
  const translatedHeaders = staffTableHeaderKeys.map((key) => t(key));

  const {
    staff, totalStaff, isPending, isFetching, isExporting, isError, error, loadAll,
    hasActiveFilters, clearFilters, saving,
    currentPage, setCurrentPage, openEdit, deleteStaff, toggleStaffStatus,
    setViewProfileData, exportStaff,
  } = useManagerStaffDirectoryContext();


  if (isPending) {
    return (
      <div className="flex flex-col h-full" role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">{t('TEXT_STAFF_DIRECTORY_LOADING')}</span>
        <div className="hidden lg:block overflow-x-auto flex-1">
          <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
            <div
              role="region"
              tabIndex={0}
              aria-label={t('STAFF_DIR_ARIA_STAFF_TABLE')}
              className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ManagerInfrastructureResponsiveTable labels={[...translatedHeaders, t('COPY_ACTIONS_3')]}>
                <table className="w-full">
                  <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                    <tr>
                      {translatedHeaders.map((header, index) => <th key={STAFF_TABLE_HEADERS[index]} className={`text-xs font-semibold uppercase tracking-wider px-4 py-3 ${index === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''} ${index === 4 || index === 5 ? 'text-end' : 'text-start'}`}>{header}</th>)}
                      <th className="text-end text-xs font-semibold uppercase tracking-wider px-4 py-3">{t('COPY_ACTIONS_3')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {STAFF_LOADING_ROWS.map((rowKey) => (
                      <tr key={rowKey} className="motion-safe:animate-pulse">
                        {Array.from({ length: STAFF_TABLE_HEADERS.length + 1 }, (_, cellIndex) => (
                          <td key={`${rowKey}-cell-${cellIndex}`} className={`px-4 py-4 ${cellIndex === 0 ? 'sticky start-0 z-10 bg-card border-e border-border' : ''}`}><div className="h-4 rounded bg-input w-24" /></td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ManagerInfrastructureResponsiveTable>
            </div>
          </div>
        </div>
        <div className="lg:hidden flex-1 p-4 space-y-3">
          {STAFF_MOBILE_ROWS.map((rowKey) => (
            <div key={rowKey} className="rounded-xl border border-border bg-card p-4 space-y-3 motion-safe:animate-pulse">
              <div className="h-4 w-2/3 rounded bg-input" />
              <div className="h-3 w-1/2 rounded bg-input" />
              <div className="grid grid-cols-2 gap-3"><div className="h-4 rounded bg-input" /><div className="h-4 rounded bg-input" /></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="m-4 rounded-xl border border-danger bg-danger-bg p-6 text-center"
        role="alert"
        data-testid="manager_hr-staff-directory-table-error"
      >
        <p className="text-sm text-danger-text">{error || t('TEXT_GENERIC_ERROR')}</p>
        <button
          type="button"
          onClick={() => { void loadAll(); }}
          disabled={isFetching}
          aria-busy={isFetching}
          data-testid="manager_hr-staff-directory-table-retry"
          className="mt-4 min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('COPY_TRY_AGAIN')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Export CSV toolbar — Rule HIGHLY RECOMMENDED */}
      <div className="flex justify-end px-4 pt-3 pb-2">
        <button
          className="min-h-11 min-w-28 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-primary-subtle text-text-secondary hover:text-primary-text disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="manager_hr-manager-hr-staff-table-button-export"
          onClick={() => { void exportStaff(); }}
          disabled={isExporting || isFetching}
          aria-busy={isExporting}
          aria-label={t('COPY_EXPORT_STAFF_LIST_AS_CSV')}
          type="button"
        >
          {isExporting
            ? <Loader2 size={18} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin" />
            : <Download size={18} strokeWidth={2} aria-hidden="true" />}
          {t('COPY_EXPORT_CSV')}
        </button>
      </div>
      <ManagerStaffDirectoryStaffTableContent
        staff={staff}
        totalStaff={totalStaff}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        saving={saving}
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        openEdit={openEdit}
        deleteStaff={async (id) => { await deleteStaff(id); }}
        toggleStaffStatus={async (item) => { await toggleStaffStatus(item); }}
        setViewProfileData={setViewProfileData}
      />
    </div>
  );
}

export const ManagerStaffPayrollAndAttendanceStaffTable = ManagerStaffDirectoryStaffTable;

