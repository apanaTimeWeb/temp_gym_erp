// RESPONSIBILITY: Renders the Attendance records data table, loading skeleton, error state with retry, empty state, and pagination.
'use client';

import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerAttendanceTrackingEmptyState from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingEmptyState';
import ManagerAttendanceTrackingResponsiveTable from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingResponsiveTable';
import ManagerAttendanceTrackingTableRow from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingTableRow';
import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/ManagerAttendanceTrackingLocalPaginationDefaults';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';

const TABLE_HEADER_KEYS = [
  'COL_NAME',
  'COL_TYPE',
  'COL_STATUS',
  'COL_DATE',
  'COL_CHECK_IN',
  'COL_CHECK_OUT',
  'COL_DURATION',
  'COL_METHOD',
  'COL_ACTIONS',
] as const;

export default function ManagerAttendanceTrackingTable() {
  const t = useTranslations('MANAGER_ATTENDANCE_TRACKING');

  const {
    records,
    totalRecords,
    isPending,
    isError,
    errorMessage,
    currentPage,
    setCurrentPage,
    setCalendarUser,
    checkOutAttendance,
    checkingOutId,
    loadAll,
  } = useManagerAttendanceTrackingLogic();

  const tableHeaders = TABLE_HEADER_KEYS.map((key) => t(key));
  const totalPages = Math.max(1, Math.ceil(totalRecords / MANAGER_ITEMS_PER_PAGE));

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col w-full">
      {isPending ? (
        <div className="motion-safe:animate-pulse p-4 space-y-3" role="status" aria-busy="true">
          {[1, 2, 3, 4, 5].map((rowNum) => (
            <div key={`skeleton-${rowNum}`} className="h-14 border-b border-border flex items-center px-4 gap-4">
              <div className="h-8 w-8 bg-skeleton-base rounded-full" />
              <div className="h-4 bg-skeleton-base rounded w-32" />
              <div className="h-4 bg-skeleton-base rounded-full w-16" />
              <div className="h-4 bg-skeleton-base rounded w-20" />
              <div className="h-4 bg-skeleton-base rounded w-20" />
              <div className="h-4 bg-skeleton-base rounded w-16" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 text-center py-16 m-4" role="alert">
          <p className="text-danger-text font-medium">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
          <span className="text-sm text-text-secondary">{t('COPY_RETRY_REQUEST')}</span>
          <button
            type="button"
            data-testid="manager_attendance-table-retry"
            onClick={() => { void loadAll(); }}
            className="min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_RETRY')}
          </button>
        </div>
      ) : (
        <div
          role="region"
          tabIndex={0}
          aria-label={t('TEXT_ATTENDANCE_TABLE_LABEL')}
          className="max-h-screen overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <ManagerAttendanceTrackingResponsiveTable labels={tableHeaders}>
            <table className="w-full text-sm" aria-label={t('TEXT_ATTENDANCE_TABLE_LABEL')}>
              <thead>
                <tr className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                  {TABLE_HEADER_KEYS.map((key, hIdx) => (
                    <th
                      key={key}
                      scope="col"
                      className={`text-start text-table-header font-bold text-text-secondary uppercase tracking-wider px-2.5 py-3.5 whitespace-nowrap ${
                        hIdx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                      }`}
                    >
                      {t(key)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r, mapIndex) => (
                  <ManagerAttendanceTrackingTableRow
                    key={r.id}
                    record={r}
                    mapIndex={mapIndex}
                    checkingOut={checkingOutId === r.id}
                    onCheckOut={(id) => {
                      void checkOutAttendance(id);
                    }}
                    onOpenCalendar={setCalendarUser}
                  />
                ))}
                {records.length === 0 && (
                  <tr>
                    <td colSpan={TABLE_HEADER_KEYS.length} className="p-0 border-b-0">
                      <ManagerAttendanceTrackingEmptyState />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </ManagerAttendanceTrackingResponsiveTable>
        </div>
      )}

      <div className="border-t border-border p-4 bg-card">
        <ManagerPagination
          data-testid="manager_attendance-managerattendancetable-managerpagination-1"
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
