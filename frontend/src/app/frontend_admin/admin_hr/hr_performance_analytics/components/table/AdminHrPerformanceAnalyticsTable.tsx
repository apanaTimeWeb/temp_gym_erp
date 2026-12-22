"use client";
// RESPONSIBILITY: Renders sortable table displaying detailed staff performance metrics.
// DATA FLOW: feature data/state and user input → AdminHrPerformanceAnalyticsTable → accessible UI/events routed to owning hooks (admin_hr/hr_performance_analytics/components/table/AdminHrPerformanceAnalyticsTable.tsx)

import { formatNumber, formatDecimal } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/utils/AdminHrPerformanceAnalyticsFormatters';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { ADMIN_HR_PERFORMANCE_ANALYTICS_ROUTES } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/config/admin_hr_performance_analytics.url_config';
import { PERFORMANCE_TABLE_HEADERS, PERFORMANCE_STATUS_CONFIG } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/constants/AdminHrPerformanceAnalyticsConstants';
import AdminHrEmptyState from '@/app/frontend_admin/admin_hr/hr_performance_analytics/components/empty_state/AdminHrPerformanceAnalyticsEmptyState';
import AdminHrPerformanceTableSortIcon from '@/app/frontend_admin/admin_hr/hr_performance_analytics/components/table/AdminHrPerformanceAnalyticsTableSortIcon';
import type { PerformanceSortKey } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/types/AdminHrPerformanceAnalyticsTypes';

import type { AdminHrPerformanceTableProps } from '@/app/frontend_admin/admin_hr/hr_performance_analytics/types/AdminHrPerformanceAnalyticsTablePropsTypes';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 7;


/**
 * AdminHrPerformanceAnalyticsTable renders the admin hr performance table UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminHrPerformanceAnalyticsTable: Renders sortable table displaying detailed staff performance metrics.
 * @dependencies Consumes AdminHrFormatters, AdminHrConstants, AdminHrEmptyState, AdminHrPerformanceTableSortIcon, AdminHrPerformanceTypes.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminHrPerformanceAnalyticsTable({
  data,
  sortKey,
  sortDir,
  onSort,
}: AdminHrPerformanceTableProps) {
  const locale = useLocale();
  const t = useTranslations();

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
      <div className="overflow-x-auto max-h-160 overflow-auto">
        <table data-admin-responsive-table className="w-full min-w-200 text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-input">
            <tr className="border-b border-border">
              {PERFORMANCE_TABLE_HEADERS.map((h, index) => (
                <th
                  key={h.key}
                  scope="col"
                  className={`px-4 py-3 text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                    index === 0 ? 'sticky start-0 z-20 bg-input border-e border-border' : ''
                  }`}
                  aria-sort={h.sortable ? (sortKey === h.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                  data-testid={`admin_hr-admin_hr-performance-table-control-map41-${index}-1`}
                >
                  {h.sortable ? (
                    <button type="button" onClick={() => onSort(h.key as PerformanceSortKey)} className="inline-flex min-h-11 items-center gap-1.5 text-start select-none hover:text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('hr.AdminAuditRepair.sortPerformanceBy', { column: t(h.labelKey) })} data-testid="hr-performance-analytics-hr-performance-analytics-table-on-sort">
                      {t(h.labelKey)}
                      <AdminHrPerformanceTableSortIcon column={h.key} sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  ) : <span>{t(h.labelKey)}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT}><AdminHrEmptyState title={t('hr.AdminHrPerformanceTable.text_04f991ef9b')} description={t('hr.AdminHrPerformanceTable.auto_36595ed797')} /></td>
              </tr>
            ) : (
              data.map((staff) => {
                const statusCfg = PERFORMANCE_STATUS_CONFIG[staff.status];
                return (
                  <tr key={staff.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                    <td className="sticky start-0 z-10 bg-card border-e border-border px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                          {staff.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={ADMIN_HR_PERFORMANCE_ANALYTICS_ROUTES.staffManagementSearch(staff.name)}
                              className="inline-flex min-h-11 items-center text-sm font-semibold text-text-primary truncate hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                              title={t('admin_hr_performance_analytics.viewInStaffManagement', { name: staff.name })}
                            >
                              {staff.name}
                            </Link>
                            <CopyButton text={staff.name} label={staff.name} />
                          </div>
                          <Link
                            href={ADMIN_HR_PERFORMANCE_ANALYTICS_ROUTES.branchDirectorySearch(staff.branchName)}
                            className="inline-flex min-h-11 items-center text-xs text-secondary hover:text-primary hover:underline truncate rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                            title={t('admin_hr_performance_analytics.viewBranch', { branchName: staff.branchName })}
                          >
                            {staff.branchName}
                          </Link>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-secondary">{staff.role}</td>
                    <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums">{formatNumber(staff.sessionsTaken, locale)}</td>
                    <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums">{formatNumber(staff.membersAdded, locale)}</td>
                    <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums">{staff.attendancePct}%</td>
                    <td className="px-4 py-3.5 text-sm font-bold text-text-primary tabular-nums">{formatDecimal(staff.rating, locale)} <span className="text-warning-text text-xs" aria-hidden="true">★</span></td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${statusCfg?.bgClass} ${statusCfg?.textClass}`} data-testid="hr-performance-analytics-hr-performance-analytics-table-status-badge">
                        {statusCfg?.labelKey ? t(statusCfg.labelKey) : staff.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
