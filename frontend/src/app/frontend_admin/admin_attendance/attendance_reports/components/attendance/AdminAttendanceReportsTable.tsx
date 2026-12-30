"use client";
// RESPONSIBILITY: Renders the Admin attendance report summary with sorting and API-backed heatmap using pure semantic tokens.
// DATA FLOW: useAdminAttendanceReportsLogic → useAdminAttendanceReportsTable → accessible tables & URL-config links.

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import AdminAttendanceReportsSortIcon from '@/app/frontend_admin/admin_attendance/attendance_reports/components/attendance/AdminAttendanceReportsSortIcon';
import { AdminAttendanceReportsEmptyState } from '@/app/frontend_admin/admin_attendance/attendance_reports/components/empty_state/AdminAttendanceReportsEmptyState';
import AdminAttendanceReportsSectionState from '@/app/frontend_admin/admin_attendance/attendance_reports/components/main_view/AdminAttendanceReportsSectionState';
import AdminAttendanceReportsProgressBar from '@/app/frontend_admin/admin_attendance/attendance_reports/components/progress_bar/AdminAttendanceReportsProgressBar';
import { ADMIN_ATTENDANCE_REPORTS_ROUTES } from '@/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config';
import { useAdminAttendanceReportsLogic } from '@/app/frontend_admin/admin_attendance/attendance_reports/hooks/useAdminAttendanceReportsLogic';
import { useAdminAttendanceReportsTable } from '@/app/frontend_admin/admin_attendance/attendance_reports/hooks/useAdminAttendanceReportsTable';
import type {
  AdminAttendanceReportsReportData,
  AttendanceSortKey,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsTableTypes';
import {
  formatNumber,
  formatPercent1dp,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/utils/AdminAttendanceReportsFormatters';
import { CopyButton } from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

const SUMMARY_TABLE_COLUMN_COUNT = 5;
const HEATMAP_TABLE_COLUMN_COUNT = 8;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/**
 * @description Renders Attendance Summary by Gym and Attendance Heatmap by Day tables with semantic tokens and mobile support.
 */
export default function AdminAttendanceReportsTable() {
  const locale = useLocale();
  const t = useTranslations();
  const { reportData, status, errorMessage, retryReport } = useAdminAttendanceReportsLogic();
  const { rows, sortKey, sortDir, handleSort } = useAdminAttendanceReportsTable(reportData?.attendanceSummary);

  const headers: ReadonlyArray<{ key: AttendanceSortKey; label: string }> = [
    { key: 'gymName', label: t('reports.AdminAuditRepair.gym') },
    { key: 'avgDailyAttendance', label: t('reports.AdminAuditRepair.avgDailyCheckIns') },
    { key: 'totalCheckIns', label: t('reports.AdminAuditRepair.totalCheckIns') },
    { key: 'attendanceRate', label: t('reports.AdminAuditRepair.attendanceRate') },
    { key: 'peakDay', label: t('reports.AdminAuditRepair.peakDay') },
  ];

  const dayLabels = {
    Mon: t('reports.AdminAuditRepair.monday'),
    Tue: t('reports.AdminAuditRepair.tuesday'),
    Wed: t('reports.AdminAuditRepair.wednesday'),
    Thu: t('reports.AdminAuditRepair.thursday'),
    Fri: t('reports.AdminAuditRepair.friday'),
    Sat: t('reports.AdminAuditRepair.saturday'),
    Sun: t('reports.AdminAuditRepair.sunday'),
  } as const;

  if (status !== 'success') {
    return <AdminAttendanceReportsSectionState status={status as 'pending' | 'success' | 'error'} errorMessage={errorMessage} onRetry={retryReport} />;
  }
  if (!reportData) return null;

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-section-title font-semibold text-text-primary">{t('reports.admin_reports_attendance.text_aff29fd842')}</h2>
        </div>
        <div className="md:max-h-96 md:overflow-auto">
          <table data-admin-responsive-table className="w-full text-start border-collapse text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card">
              <tr>
                {headers.map((header, index) => {
                  const isFirst = index === 0;
                  return (
                    <th
                      key={header.key}
                      scope="col"
                      className={`px-5 py-3 text-start text-table-header font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                        isFirst ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border' : ''
                      }`}
                      aria-sort={sortKey === header.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(header.key)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded text-start select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                        aria-label={t('admin_attendance_reports.shared.sortBy', { header: header.label })}
                        data-testid={`admin_attendance-admin_attendance-attendance-control-${index}`}
                      >
                        <span>{header.label}</span>
                        <AdminAttendanceReportsSortIcon column={header.key} sortKey={sortKey} sortDir={sortDir} />
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={SUMMARY_TABLE_COLUMN_COUNT}>
                    <AdminAttendanceReportsEmptyState
                      title={t('reports.admin_reports_attendance.text_0e47830c90')}
                      description={t('reports.admin_reports_attendance.auto_1d0c4b148c')}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.gymId} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                    <td data-label={headers[0].label} className="max-md:static md:sticky md:start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-5 py-4 text-sm font-semibold text-text-primary md:whitespace-nowrap">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Link
                          href={ADMIN_ATTENDANCE_REPORTS_ROUTES.GYMS_BRANCHES_DIRECTORY(row.gymName)}
                          className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded break-words"
                          title={t('reports.admin_reports_attendance.viewGymTitle', { gym: row.gymName })}
                        >
                          {displayValue(row.gymName)}
                        </Link>
                        <CopyButton
                          value={row.gymName}
                          label={t('reports.admin_reports_attendance.copyGymAria')}
                          className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                        />
                      </div>
                    </td>
                    <td data-label={headers[1].label} className="px-5 py-4 text-sm text-text-primary md:whitespace-nowrap">
                      {Number.isFinite(row.avgDailyAttendance) ? formatNumber(row.avgDailyAttendance, locale) : displayValue(row.avgDailyAttendance)}
                    </td>
                    <td data-label={headers[2].label} className="px-5 py-4 text-sm text-text-primary md:whitespace-nowrap">{formatNumber(row.totalCheckIns, locale)}</td>
                    <td data-label={headers[3].label} className="px-5 py-4 md:whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-20 max-w-24">
                          <AdminAttendanceReportsProgressBar
                            value={row.attendanceRate}
                            label={t('reports.admin_reports_attendance.auto_attendanceRate', { gym: row.gymName })}
                            variant="success"
                          />
                        </div>
                        <span className="text-sm font-semibold text-text-primary">{formatPercent1dp(row.attendanceRate, locale)}%</span>
                      </div>
                    </td>
                    <td data-label={headers[4].label} className="px-5 py-4 md:whitespace-nowrap">
                      <span
                        className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-badge font-semibold bg-primary-subtle text-primary-text border border-border"
                        data-testid={`reports-analytics-reports-analytics-attendance-status-badge-${row.gymId}`}
                      >
                        {displayValue(dayLabels[row.peakDay as keyof typeof dayLabels] ?? row.peakDay)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-section-title font-semibold text-text-primary">{t('admin_attendance_reports.heatmapTitle')}</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-secondary">
            <span>{t('reports.admin_reports_attendance.text_cabfc9d38a')}</span>
            <span>{t('reports.admin_reports_attendance.text_ff8daa2365')}</span>
            <span>{t('reports.admin_reports_attendance.text_c040292c67')}</span>
            <span>{t('reports.admin_reports_attendance.text_4e0fa4378f')}</span>
          </div>
        </div>
        <div className="p-5 md:max-h-96 md:overflow-auto">
          <table data-admin-responsive-table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card">
              <tr>
                <th scope="col" className="max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border text-start text-table-header font-semibold text-secondary uppercase tracking-wider pb-3 pe-4 md:w-32">
                  {t('reports.admin_reports_attendance.text_bc4359231d')}
                </th>
                {WEEKDAYS.map((day) => (
                  <th key={day} scope="col" className="text-center text-table-header font-semibold text-secondary uppercase tracking-wider pb-3 px-1">
                    {dayLabels[day]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={HEATMAP_TABLE_COLUMN_COUNT}>
                    <AdminAttendanceReportsEmptyState
                      title={t('reports.admin_reports_attendance.text_c221964277')}
                      description={t('reports.admin_reports_attendance.auto_f0707f1ee7')}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((gym) => {
                  const heatmap = (reportData as AdminAttendanceReportsReportData).attendanceHeatmap ?? [];
                  const byDay = heatmap.filter((cell) => cell.gymId === gym.gymId);
                  return (
                    <tr key={gym.gymId} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                      <td className="sticky start-0 bg-card group-hover:bg-surface-hover border-e border-border text-sm font-medium text-text-primary pe-4 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={ADMIN_ATTENDANCE_REPORTS_ROUTES.GYMS_BRANCHES_DIRECTORY(gym.gymName)}
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                            title={t('reports.admin_reports_attendance.viewGymTitle', { gym: gym.gymName })}
                          >
                            {displayValue(gym.gymName)}
                          </Link>
                          <CopyButton
                            value={gym.gymName}
                            label={t('reports.admin_reports_attendance.copyGymAria')}
                            className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                          />
                        </div>
                      </td>
                      {WEEKDAYS.map((day) => {
                        const cell = byDay.find((item) => item.day === day);
                        const rate = cell?.rate;
                        const cellClass =
                          rate === undefined
                            ? 'bg-input text-disabled border border-border'
                            : rate >= 80
                              ? 'bg-success-bg text-success-text border border-success'
                              : rate >= 60
                                ? 'bg-warning-bg text-warning-text border border-warning'
                                : rate >= 40
                                  ? 'bg-info-bg text-info-text border border-info'
                                  : 'bg-danger-bg text-danger-text border border-danger';
                        return (
                          <td key={day} className="px-1 py-1">
                            <div
                              className={`w-full h-9 rounded-lg flex items-center justify-center text-xs font-bold ${cellClass}`}
                              aria-label={
                                cell
                                  ? `${dayLabels[day]}: ${rate === undefined ? displayValue(null) : `${formatPercent1dp(rate, locale)}%`}`
                                  : `${dayLabels[day]}: ${t('reports.admin_reports_attendance.text_c221964277')}`
                              }
                            >
                              {rate === undefined ? displayValue(null) : `${formatPercent1dp(rate, locale)}%`}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
