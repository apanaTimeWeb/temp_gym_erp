// RESPONSIBILITY: Renders the Attendance records data table, loading skeleton, error state, empty state, and pagination.
'use client';

import { useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/ManagerAttendanceTrackingLocalPaginationDefaults';

import ManagerAttendanceTrackingEmptyState from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingEmptyState';
import ManagerAttendanceTrackingTableRow from '@/app/frontend_manager/manager_attendance/attendance_tracking/components/ManagerAttendanceTrackingTableRow';
import { ATTENDANCE_TABLE_HEADERS } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_shared.constants';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';

const TABLE_COLUMN_COUNT = 9;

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
  } = useManagerAttendanceTrackingLogic();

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
        <div className="text-center py-16 m-4" role="alert">
          <p className="text-danger-text font-medium">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
          <span className="text-sm text-text-secondary">{t('COPY_RETRY_REQUEST')}</span>
        </div>
      ) : (
        <div className="max-h-screen overflow-auto">
          <ManagerInfrastructureResponsiveTable labels={ATTENDANCE_TABLE_HEADERS}>
            <table className="w-full text-sm">
              <thead>
                <tr className="sticky top-0 z-20 bg-surface-highlight border-b border-border">
                  {ATTENDANCE_TABLE_HEADERS.map((h, hIdx) => (
                    <th
                      key={h}
                      className={`text-start text-xs font-bold text-text-secondary uppercase tracking-wider px-2.5 py-3.5 whitespace-nowrap ${
                        hIdx === 0 ? 'sticky start-0 z-30 bg-surface-highlight border-e border-border' : ''
                      }`}
                    >
                      {h}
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
                    <td colSpan={TABLE_COLUMN_COUNT} className="p-0 border-b-0">
                      <ManagerAttendanceTrackingEmptyState />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </ManagerInfrastructureResponsiveTable>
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
