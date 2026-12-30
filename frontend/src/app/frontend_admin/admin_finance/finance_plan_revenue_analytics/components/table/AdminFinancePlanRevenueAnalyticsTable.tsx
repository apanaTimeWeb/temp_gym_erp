"use client";
// RESPONSIBILITY: Renders the paginated, searchable, sortable Admin plan revenue table.
// DATA FLOW: feature data/state and user input → AdminFinancePlanRevenueAnalyticsTable → accessible UI/events routed to owning hooks (admin_finance/finance_plan_revenue_analytics/components/table/AdminFinancePlanRevenueAnalyticsTable.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import { ADMIN_FINANCE_PLAN_REVENUE_DEFAULT_CURRENCY_CODE, PLANS_ITEMS_PER_PAGE, REVENUE_TABLE_HEADERS } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/constants/AdminFinancePlanRevenueAnalyticsConstants';
import { ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_ROUTES } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/config/admin_finance_plan_revenue_analytics.url_config';
import type { RevenueSortKey } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/types/AdminFinancePlanRevenueAnalyticsTypes';
import { AdminPlansFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/utils/AdminFinancePlanRevenueAnalyticsFormatCurrency';
import { formatNumber, formatPercent1dp } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/utils/AdminFinancePlanRevenueAnalyticsFormatters';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/AdminFinancePlanRevenueAnalyticsPagination';
import AdminPlansEmptyState from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/empty_state/AdminFinancePlanRevenueAnalyticsEmptyState';
import type { AdminPlansRevenueTableProps } from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/types/AdminFinancePlanRevenueAnalyticsTablePropsTypes';
import AdminPlansRevenueTableSortIcon from '@/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/components/table/AdminFinancePlanRevenueAnalyticsTableSortIcon';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 6;
/**
 * AdminFinancePlanRevenueAnalyticsTable renders the admin plans revenue table UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinancePlanRevenueAnalyticsTable: Renders the paginated, searchable, sortable Admin plan revenue table.
 * @dependencies Consumes AdminPlansConstants, AdminPlansRevenueTypes, AdminPlansFormatCurrency, AdminPlansFormatters, AdminNavigationLayoutPagination.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinancePlanRevenueAnalyticsTable({ data, sortKey, sortDir, onSort, currentPage, totalPages, totalItems, onPageChange }: AdminPlansRevenueTableProps) {
  const locale = useLocale();
  const t = useTranslations();

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col">
      <div className="md:max-h-160 md:overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border">
              {REVENUE_TABLE_HEADERS.map((header, index) => {
                const isSorted = sortKey === header.key;
                const sort = isSorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none';
                return (
                  <th
                    key={header.key}
                    scope="col"
                    aria-sort={sort}
                    className={`px-4 py-3 text-start text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      index === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    }`}
                  >
                    {header.sortable ? (
                      <button type="button" onClick={() => onSort(header.key as RevenueSortKey)} className="inline-flex min-h-11 items-center gap-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" aria-label={t('plans.AdminPlansRevenueTable.auto_sortBy', { column: t(header.labelKey), direction: isSorted ? (sortDir === 'asc' ? t('plans.AdminPlansRevenueTable.auto_ascending') : t('plans.AdminPlansRevenueTable.auto_descending')) : t('plans.AdminPlansRevenueTable.auto_unsorted') })} data-testid={`admin_plans-admin_plans-revenue-table-sort-${index}`}>
                        {t(header.labelKey)}
                        <AdminPlansRevenueTableSortIcon column={header.key as RevenueSortKey} sortKey={sortKey} sortDir={sortDir} />
                      </button>
                    ) : t(header.labelKey)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.length === 0 ? (
              <tr><td colSpan={TABLE_COLUMN_COUNT}><AdminPlansEmptyState title={t('plans.AdminPlansRevenueTable.text_6a50bf56d9')} description={t('plans.AdminPlansRevenueTable.auto_7a5702dc84')} /></td></tr>
            ) : data.map((row) => (
              <tr key={row.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                <td className="max-md:static sticky start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-4 py-3 text-sm font-semibold text-text-primary whitespace-nowrap">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Link
                      href={`${ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_ROUTES.plansCatalog}?search=${encodeURIComponent(row.planName)}`}
                      className="inline-flex md:min-h-11 items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                      title={t('plans.AdminPlansRevenueTable.viewInPlansCatalog', { plan: row.planName })}
                    >
                      {row.planName}
                    </Link>
                    <CopyButton text={row.planName} label={row.planName} />
                  </div>
                </td>
                <td className="px-4 py-3.5 whitespace-nowrap"><span className="inline-flex w-fit px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary" data-testid="plans-revenue-analytics-plans-revenue-analytics-table-status-badge">{row.tier}</span></td>
                <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums whitespace-nowrap">{formatNumber(row.activeSubscriptions, locale)}</td>
                <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums whitespace-nowrap">{row.newSignups > 0 ? `+${formatNumber(row.newSignups, locale)}` : formatNumber(row.newSignups, locale)}</td>
                <td className="px-4 py-3.5 text-sm font-medium text-text-primary tabular-nums whitespace-nowrap">{formatPercent1dp(row.renewalRate, locale)}%</td>
                <td className="px-4 py-3.5 text-sm font-black text-text-primary tabular-nums whitespace-nowrap">{AdminPlansFormatCurrency(row.totalRevenue, row.currency ?? ADMIN_FINANCE_PLAN_REVENUE_DEFAULT_CURRENCY_CODE, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border p-4 bg-floating">
        <AdminNavigationLayoutPagination currentPage={currentPage} totalPages={totalPages} totalItems={totalItems} itemsPerPage={PLANS_ITEMS_PER_PAGE} onPageChange={onPageChange} />
      </div>
    </div>
  );
}
