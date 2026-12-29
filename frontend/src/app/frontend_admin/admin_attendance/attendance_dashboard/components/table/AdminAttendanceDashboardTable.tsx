"use client";
// RESPONSIBILITY: Renders the paginated member attendance records table with masked PII, localized timestamps, and URL-config navigation.
// DATA FLOW: useAdminAttendanceLogic & store → AdminAttendanceDashboardTable → accessible table rows & pagination.

import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, ChevronsUpDown, Clock, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/AdminAttendanceDashboardPagination';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/AdminAttendanceDashboardTableSkeleton';
import AdminAttendanceEmptyState from '@/app/frontend_admin/admin_attendance/attendance_dashboard/components/empty_state/AdminAttendanceDashboardEmptyState';
import { ADMIN_ATTENDANCE_DASHBOARD_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config';
import {
  ATTENDANCE_ITEMS_PER_PAGE,
  ATTENDANCE_STATUS_LABEL_KEYS,
  ATTENDANCE_TABLE_HEADER_KEYS,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/constants/AdminAttendanceDashboardConstants';
import { useAdminAttendanceLogic } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/hooks/useAdminAttendanceDashboardLogic';
import { useAdminAttendanceStore } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/state/useAdminAttendanceDashboardStore';
import type {
  AttendanceSortDirection,
  AttendanceSortKey,
  AttendanceStatus,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';
import {
  computeDuration,
  formatAttendanceTime,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardFormatters';
import { maskSensitiveData } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardMaskSensitiveData';
import { CopyButton } from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

const TABLE_COLUMN_COUNT = ATTENDANCE_TABLE_HEADER_KEYS.length;

const ATTENDANCE_SORT_KEYS: AttendanceSortKey[] = [
  'memberName',
  'branchName',
  'planName',
  'trainerName',
  'checkInTime',
  'checkOutTime',
  'duration',
  'status',
];

const STATUS_BADGE_CONFIG: Record<AttendanceStatus, { className: string; icon: typeof CheckCircle2 }> = {
  PRESENT: { className: 'bg-success-bg text-success-text border border-success', icon: CheckCircle2 },
  LATE: { className: 'bg-warning-bg text-warning-text border border-warning', icon: Clock },
  ABSENT: { className: 'bg-danger-bg text-danger-text border border-danger', icon: AlertCircle },
};

/**
 * @description Renders paginated member attendance table with token-compliant styling, mobile sticky column, and masked PII.
 * @dependencies Consumes useAdminAttendanceLogic, useAdminAttendanceStore, ADMIN_ATTENDANCE_DASHBOARD_ROUTES, displayValue, maskSensitiveData.
 * @edge-case Renders skeleton during initial load, error recovery alert on failure, and empty state on zero matching rows.
 */
export default function AdminAttendanceDashboardTable() {
  const t = useTranslations();
  const locale = useLocale();
  const { records, allFilteredCount, totalPages, status, error, retryRecords } = useAdminAttendanceLogic();
  const { search, statusFilter, branchFilter, dateRange, startDate, endDate, currentPage, setCurrentPage, setSearch, setStatusFilter, setBranchFilter, setDateRange, setStartDate, setEndDate } = useAdminAttendanceStore();
  const [sortKey, setSortKey] = useState<AttendanceSortKey>('checkInTime');
  const [sortDirection, setSortDirection] = useState<AttendanceSortDirection>('desc');

  const sortedRecords = useMemo(
    () =>
      [...records].sort((left, right) => {
        const value = (record: typeof left): string | number => {
          if (sortKey === 'duration') {
            const start = record.checkInTime ? Date.parse(record.checkInTime) : Number.NaN;
            const end = record.checkOutTime ? Date.parse(record.checkOutTime) : Number.NaN;
            return Number.isFinite(start) && Number.isFinite(end) ? end - start : -1;
          }
          if (sortKey === 'checkInTime' || sortKey === 'checkOutTime') {
            const raw = record[sortKey];
            return raw ? Date.parse(raw) : -1;
          }
          return record[sortKey] ?? '';
        };
        const a = value(left);
        const b = value(right);
        const comparison =
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : String(a).localeCompare(String(b), locale, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? comparison : -comparison;
      }),
    [records, sortKey, sortDirection, locale],
  );

  const hasFilters =
    search !== '' ||
    statusFilter !== 'ALL' ||
    branchFilter !== 'ALL' ||
    dateRange !== 'TODAY' ||
    startDate !== '' ||
    endDate !== '';

  if (status === 'pending' && records.length === 0) {
    return <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />;
  }

  if (status === 'error' && records.length === 0) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-danger bg-danger-bg p-5">
        <p className="text-sm text-danger-text">{error || t('attendance.AdminAttendanceError.text_b304c3222c')}</p>
        <button
          type="button"
          onClick={() => void retryRecords()}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-input bg-card px-3 text-sm font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="attendance-dashboard-attendance-dashboard-table-retry-records"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('attendance.admin_attendance_main.text_9f5cd8a2e8')}
        </button>
      </div>
    );
  }

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setBranchFilter('ALL');
    setDateRange('TODAY');
    setStartDate('');
    setEndDate('');
  };

  if (status === 'success' && records.length === 0) {
    return <AdminAttendanceEmptyState hasFilters={hasFilters} onClearFilters={handleClearFilters} />;
  }

  return (
    <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
      <div className="max-h-96 overflow-x-auto overflow-y-auto">
        <table data-admin-responsive-table className="w-full text-start border-collapse text-xs sm:text-sm">
          <thead className="sticky top-0 z-10 bg-surface-zebra border-b border-border shadow-card">
            <tr>
              {ATTENDANCE_TABLE_HEADER_KEYS.map((key, index) => {
                const columnSortKey = ATTENDANCE_SORT_KEYS[index];
                const active = sortKey === columnSortKey;
                const isFirst = index === 0;
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className={`px-4 py-3 text-table-header font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      isFirst ? 'sticky start-0 z-20 bg-surface-zebra border-e border-border' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (active) setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
                        else {
                          setSortKey(columnSortKey);
                          setSortDirection('asc');
                        }
                      }}
                      className="inline-flex min-h-11 items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      aria-label={t('attendance.admin_attendance_table.sortBy', { header: t(key) })}
                      data-testid={`attendance-dashboard-table-sort-${columnSortKey}`}
                    >
                      {t(key)}
                      {active ? (
                        sortDirection === 'asc' ? (
                          <ChevronUp size={18} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
                        )
                      ) : (
                        <ChevronsUpDown size={18} strokeWidth={2} aria-hidden="true" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedRecords.map((record) => {
              const badge = STATUS_BADGE_CONFIG[record.status] ?? {
                className: 'bg-input text-secondary border border-border',
                icon: AlertCircle,
              };
              const BadgeIcon = badge.icon;
              return (
                <tr key={record.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="px-4 py-3 sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-subtle flex items-center justify-center text-primary-text text-xs font-bold shrink-0">
                        {displayValue(record.memberName).charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.MEMBERS_DIRECTORY(record.memberName)}
                            className="text-sm font-semibold text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                            title={t('attendance.table.viewMemberTitle')}
                          >
                            {displayValue(record.memberName)}
                          </Link>
                          <CopyButton
                            value={record.memberName}
                            label={t('attendance.table.copyMemberAria')}
                            className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                          />
                        </div>
                        <p className="text-xs text-secondary">{maskSensitiveData(record.memberPhone)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link
                      href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.GYMS_BRANCHES_DIRECTORY(record.branchName)}
                      className="text-sm text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                      title={t('attendance.table.viewBranchTitle')}
                    >
                      {displayValue(record.branchName)}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {record.planName ? (
                      <Link
                        href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.BILLING_PLANS_CATALOG(record.planName)}
                        className="text-sm text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                        title={t('attendance.table.viewPlanTitle', { plan: record.planName })}
                      >
                        {displayValue(record.planName)}
                      </Link>
                    ) : (
                      <span className="text-sm text-text-primary">{displayValue(null)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {record.sessionType === 'PT' && record.trainerName ? (
                      <Link
                        href={ADMIN_ATTENDANCE_DASHBOARD_ROUTES.HR_STAFF_MANAGEMENT(record.trainerName)}
                        className="text-sm text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                        title={t('attendance.table.viewTrainerTitle')}
                      >
                        {displayValue(record.trainerName)}
                      </Link>
                    ) : (
                      <span className="text-sm text-text-primary">{displayValue(null)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm text-text-primary">{formatAttendanceTime(record.checkInTime, locale)}</span>
                      {record.checkInMethod ? (
                        <span className="text-badge font-semibold px-1.5 py-0.5 rounded bg-primary-subtle text-primary-text border border-border">
                          {record.checkInMethod}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm text-text-primary">{formatAttendanceTime(record.checkOutTime, locale)}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="text-sm text-secondary">{computeDuration(record.checkInTime, record.checkOutTime)}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-badge font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${badge.className}`}
                      data-testid={`admin_attendance-admin_attendance-table-status-${record.id}`}
                    >
                      <BadgeIcon size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{t(ATTENDANCE_STATUS_LABEL_KEYS[record.status] ?? record.status)}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border px-4 pt-2">
        <p className="text-xs text-secondary">{t('attendance.admin_attendance_table.pageSortNotice')}</p>
      </div>
      <div className="border-t border-border">
        <AdminNavigationLayoutPagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={allFilteredCount}
          itemsPerPage={ATTENDANCE_ITEMS_PER_PAGE}
        />
      </div>
    </div>
  );
}
