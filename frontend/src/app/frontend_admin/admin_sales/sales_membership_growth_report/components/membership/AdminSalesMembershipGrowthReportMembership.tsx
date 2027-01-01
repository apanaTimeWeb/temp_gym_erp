"use client";
// RESPONSIBILITY: Renders the Membership Growth report — new members, renewals, exits, and net growth per branch.
// DATA FLOW: useAdminSalesMembershipGrowthReportLogic → AdminSalesMembershipGrowthReportMembership → accessible UI.

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { displayValue } from '@/lib/display_value';
import { CopyButton } from '@/components/ui/CopyButton';
import { ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config';
import { formatNumber } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/utils/AdminSalesMembershipGrowthReportFormatters';
import { useAdminSalesMembershipGrowthReportLogic } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/hooks/useAdminSalesMembershipGrowthReportLogic';
import AdminSalesMembershipGrowthReportSectionState from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/components/main_view/AdminSalesMembershipGrowthReportSectionState';
import { AdminSalesMembershipGrowthReportAnalyticsEmptyState as AdminSalesMembershipGrowthReportEmptyState } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/components/empty_state/AdminSalesMembershipGrowthReportEmptyState';

const TABLE_COLUMN_COUNT = 6;

const TABLE_HEADERS = [
  'reports.AdminAuditRepair.gym',
  'reports.AdminAuditRepair.activeMembers',
  'reports.AdminAuditRepair.newMembers',
  'reports.AdminAuditRepair.renewals',
  'reports.AdminAuditRepair.exits',
  'reports.AdminAuditRepair.netGrowth',
] as const;

export default function AdminSalesMembershipGrowthReportAnalyticsMembership() {
  const locale = useLocale();
  const t = useTranslations();

  const { reportData, status, retryReport } = useAdminSalesMembershipGrowthReportLogic();
  if (status !== 'success') {
    return (
      <AdminSalesMembershipGrowthReportSectionState
        status={status as 'pending' | 'success' | 'error'}
        onRetry={retryReport}
      />
    );
  }
  if (!reportData) return null;

  const rows = reportData.membershipGrowth;
  const totalActive = rows.reduce((sum, row) => sum + row.activeMembers, 0);
  const totalNew = rows.reduce((sum, row) => sum + row.newMembers, 0);
  const totalRenewals = rows.reduce((sum, row) => sum + row.renewals, 0);
  const totalExits = rows.reduce((sum, row) => sum + row.exits, 0);
  const totalNet = rows.reduce((sum, row) => sum + row.netGrowth, 0);

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-border p-4 sm:p-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary">{t('sales_membership_growth_report.visualHeading')}</h3>
            <p className="text-xs text-secondary mt-0.5">{t('sales_membership_growth_report.visualSubheading')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-secondary">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
              {t('sales_membership_growth_report.legendNew')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-info" aria-hidden="true" />
              {t('sales_membership_growth_report.legendRenewals')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-danger" aria-hidden="true" />
              {t('sales_membership_growth_report.legendExits')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {rows.map((row) => {
            const totalAcquired = (row.newMembers + row.renewals) || 1;
            const newSharePercent = Math.min(100, Math.max(0, Math.round((row.newMembers / totalAcquired) * 100)));
            return (
              <div key={row.gymId} className="p-3.5 rounded-lg border border-border bg-floating flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Link
                      href={ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES.branchDirectorySearch(row.gymName)}
                      className="inline-flex min-h-11 items-center text-xs font-bold text-text-primary truncate hover:underline hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded motion-safe:transition-colors motion-safe:duration-base"
                      title={t('sales_membership_growth_report.viewBranchTitle', { name: row.gymName })}
                    >
                      {displayValue(row.gymName)}
                    </Link>
                    <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${row.netGrowth >= 0 ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                      {t('sales_membership_growth_report.netBadge', { count: `${row.netGrowth >= 0 ? '+' : ''}${formatNumber(row.netGrowth, locale)}` })}
                    </span>
                  </div>
                  <div className="text-xs text-secondary mb-2.5">
                    {t('sales_membership_growth_report.activeLabel')}:{' '}
                    <strong className="text-text-primary">{formatNumber(row.activeMembers, locale)}</strong>
                  </div>

                  <progress
                    value={newSharePercent}
                    max={100}
                    aria-label={t('sales_membership_growth_report.shareBarAria', { name: row.gymName })}
                    className="block h-2.5 w-full appearance-none overflow-hidden rounded-full bg-info [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-info [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-success [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-success"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-border text-center text-xs">
                  <div>
                    <span className="text-secondary block">{t('sales_membership_growth_report.shortNew')}</span>
                    <strong className="text-success-text font-bold">+{formatNumber(row.newMembers, locale)}</strong>
                  </div>
                  <div>
                    <span className="text-secondary block">{t('sales_membership_growth_report.shortRenew')}</span>
                    <strong className="text-info-text font-bold">{formatNumber(row.renewals, locale)}</strong>
                  </div>
                  <div>
                    <span className="text-secondary block">{t('sales_membership_growth_report.shortExit')}</span>
                    <strong className="text-danger-text font-bold">{row.exits > 0 ? '-' : ''}{formatNumber(row.exits, locale)}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border bg-floating">
          <h2 className="text-base font-semibold text-text-primary">{t('reports.admin_reports_membership.text_fd05c3efa5')}</h2>
          <p className="text-xs text-secondary mt-0.5">{t('reports.admin_reports_membership.text_e044ab4747')}</p>
        </div>
        <div className="max-h-160 overflow-x-auto overflow-y-auto">
          <table data-admin-responsive-table className="w-full md:min-w-200 text-sm max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
            <thead>
              <tr className="sticky top-0 z-10 bg-floating border-b border-border">
                {TABLE_HEADERS.map((headingKey, headingIndex) => (
                  <th
                    key={headingKey}
                    scope="col"
                    className={`px-5 py-3 text-start text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      headingIndex === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    }`}
                  >
                    {t(headingKey)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}>
                    <AdminSalesMembershipGrowthReportEmptyState
                      title={t('reports.admin_reports_membership.emptyTitle')}
                      description={t('reports.admin_reports_membership.emptyDescription')}
                    />
                  </td>
                </tr>
              ) : (
                rows.map((row, rowIndex) => (
                  <tr key={row.gymId} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                    <td className="px-5 py-4 text-sm font-semibold text-text-primary md:sticky md:start-0 bg-card md:border-e md:border-border">
                      <div className="flex items-center gap-2">
                        <Link
                          href={ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES.branchDirectorySearch(row.gymName)}
                          className="inline-flex min-h-11 items-center hover:underline hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded motion-safe:transition-colors motion-safe:duration-base"
                          title={t('sales_membership_growth_report.viewBranchTitle', { name: row.gymName })}
                        >
                          {displayValue(row.gymName)}
                        </Link>
                        <CopyButton text={row.gymName} label={t('sales_membership_growth_report.copyGymName')} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-text-primary whitespace-nowrap tabular-nums">{formatNumber(row.activeMembers, locale)}</td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text" data-testid={`admin_sales-adminreportsmembership-status-1-map41-${rowIndex}-1`}>
                        +{formatNumber(row.newMembers, locale)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text" data-testid={`admin_sales-adminreportsmembership-status-2-map41-${rowIndex}-2`}>
                        {formatNumber(row.renewals, locale)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text" data-testid={`admin_sales-adminreportsmembership-status-3-map41-${rowIndex}-3`}>
                        {row.exits > 0 ? '-' : ''}{formatNumber(row.exits, locale)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${row.netGrowth >= 0 ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`} data-testid={`admin_sales-adminreportsmembership-status-4-map41-${rowIndex}-4`}>
                        {row.netGrowth >= 0 ? '+' : ''}{formatNumber(row.netGrowth, locale)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="max-md:block">
              <tr className="bg-floating border-t-2 border-border font-bold max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-2 max-md:p-4">
                <td className="px-5 py-3 text-sm text-text-primary md:sticky md:start-0 bg-floating md:border-e md:border-border max-md:col-span-2 max-md:p-0">
                  {t('reports.admin_reports_membership.text_b25928c699')}
                </td>
                <td className="px-5 py-3 text-sm text-text-primary whitespace-nowrap tabular-nums max-md:p-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2">
                  <span className="md:hidden text-xs font-semibold uppercase tracking-wider text-secondary">{t('reports.AdminAuditRepair.activeMembers')}</span>
                  <span>{formatNumber(totalActive, locale)}</span>
                </td>
                <td className="px-5 py-3 text-sm text-success-text whitespace-nowrap tabular-nums max-md:p-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2">
                  <span className="md:hidden text-xs font-semibold uppercase tracking-wider text-secondary">{t('reports.AdminAuditRepair.newMembers')}</span>
                  <span>+{formatNumber(totalNew, locale)}</span>
                </td>
                <td className="px-5 py-3 text-sm text-info-text whitespace-nowrap tabular-nums max-md:p-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2">
                  <span className="md:hidden text-xs font-semibold uppercase tracking-wider text-secondary">{t('reports.AdminAuditRepair.renewals')}</span>
                  <span>{formatNumber(totalRenewals, locale)}</span>
                </td>
                <td className="px-5 py-3 text-sm text-danger-text whitespace-nowrap tabular-nums max-md:p-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2">
                  <span className="md:hidden text-xs font-semibold uppercase tracking-wider text-secondary">{t('reports.AdminAuditRepair.exits')}</span>
                  <span>{totalExits > 0 ? '-' : ''}{formatNumber(totalExits, locale)}</span>
                </td>
                <td className={`px-5 py-3 text-sm whitespace-nowrap tabular-nums max-md:p-0 max-md:flex max-md:items-center max-md:justify-between max-md:gap-2 ${totalNet >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
                  <span className="md:hidden text-xs font-semibold uppercase tracking-wider text-secondary">{t('reports.AdminAuditRepair.netGrowth')}</span>
                  <span>{totalNet >= 0 ? '+' : ''}{formatNumber(totalNet, locale)}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
