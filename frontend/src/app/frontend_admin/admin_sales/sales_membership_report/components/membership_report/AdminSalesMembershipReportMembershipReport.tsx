"use client";
// RESPONSIBILITY: Renders the sortable membership receivable report and its server-backed empty/error states.
// DATA FLOW: useAdminSalesLogic → AdminSalesAnalyticsMembershipReport → accessible sortable UI table.

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { CopyButton } from '@/components/ui/CopyButton';
import { ADMIN_SALES_MEMBERSHIP_REPORT_ROUTES } from '@/app/frontend_admin/admin_sales/sales_membership_report/config/admin_sales_membership_report.url_config';
import { useAdminSalesLogic } from '@/app/frontend_admin/admin_sales/sales_membership_report/hooks/useAdminSalesMembershipReportLogic';
import { AdminSalesFormatCurrency } from '@/app/frontend_admin/admin_sales/sales_membership_report/utils/AdminSalesMembershipReportFormatCurrency';
import { displayValue } from '@/app/frontend_admin/admin_sales/sales_membership_report/utils/AdminSalesMembershipReportDisplayValue';
import { sortAdminSalesMembershipReportRows } from '@/app/frontend_admin/admin_sales/sales_membership_report/utils/AdminSalesMembershipReportSortRows';
import AdminSalesEmptyState from '@/app/frontend_admin/admin_sales/sales_membership_report/components/empty_state/AdminSalesMembershipReportEmptyState';
import type { AdminSalesMembershipSortKey } from '@/app/frontend_admin/admin_sales/sales_membership_report/types/AdminSalesMembershipReportUiTypes';
import type { AdminSalesSortDirection } from '@/app/frontend_admin/admin_sales/sales_membership_report/types/AdminSalesMembershipReportSortTypes';

/**
 * AdminSalesAnalyticsMembershipReport renders the admin sales membership report UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default function AdminSalesAnalyticsMembershipReport() {
  const locale = useLocale();
  const t = useTranslations();

  const {
    membershipReport,
    membershipTotals,
    membershipReportStatus,
    membershipReportError,
    retryMembershipReport,
  } = useAdminSalesLogic();
  const [sortKey, setSortKey] = useState<AdminSalesMembershipSortKey>('receivable');
  const [sortDir, setSortDir] = useState<AdminSalesSortDirection>('desc');

  const sortedRows = useMemo(
    () => sortAdminSalesMembershipReportRows(membershipReport, sortKey, sortDir),
    [membershipReport, sortKey, sortDir],
  );

  const handleSort = (key: AdminSalesMembershipSortKey) => {
    if (sortKey === key) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  const sortableColumns: Array<{ key: AdminSalesMembershipSortKey; label: string }> = [
    { key: 'plan', label: t('sales.AdminAuditRepair.plan') },
    { key: 'receivable', label: t('sales.AdminAuditRepair.totalReceivable') },
    { key: 'received', label: t('sales.AdminAuditRepair.amountReceived') },
    { key: 'remaining', label: t('sales.AdminAuditRepair.remaining') },
    { key: 'refund', label: t('sales.AdminAuditRepair.refund') },
  ];

  if (membershipReportStatus === 'pending') {
    return (
      <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden" aria-busy="true" aria-label={t('sales.admin_sales_membership_report.text_a873abb3d3')}>
        <div className="max-h-160 overflow-x-auto overflow-y-auto">
          <table data-admin-responsive-table className="w-full md:min-w-200 text-sm">
            <thead className="sticky top-0 z-10 bg-floating border-b border-border">
              <tr>
                {sortableColumns.map(({ key, label }, idx) => (
                  <th key={key} scope="col" className={`px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-secondary whitespace-nowrap ${idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''}`}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {['s1', 's2', 's3', 's4', 's5'].map((rowKey) => (
                <tr key={rowKey} className="motion-safe:animate-pulse bg-card motion-safe:duration-base">
                  {sortableColumns.map(({ key }, idx) => (
                    <td key={key} className={`px-4 py-4 ${idx === 0 ? 'sticky start-0 bg-card border-e border-border' : ''}`}>
                      <div className="h-4 w-24 rounded bg-skeleton-base" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (membershipReportStatus === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-danger-bg p-4">
        <div>
          <p className="font-medium text-danger-text">{membershipReportError || t('sales.admin_sales_membership_report.auto_8bae4e6d16')}</p>
          <p className="mt-1 text-sm text-secondary">{t('sales.admin_sales_membership_report.auto_refreshSales')}</p>
        </div>
        <button
          type="button"
          onClick={() => void retryMembershipReport()}
          className="min-h-11 min-w-11 rounded-md border border-border bg-card px-4 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          data-testid="sales-analytics-sales-analytics-membership-report-retry-membership-report"
        >
          {t('sales.SalesError.text_042c862e44')}
        </button>
      </div>
    );
  }

  if (sortedRows.length === 0) {
    return (
      <AdminSalesEmptyState
        message={t('sales.admin_sales_membership_report.auto_b254e610f8')}
        subtext={t('sales.admin_sales_membership_report.auto_noMembershipRecords')}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="max-h-160 overflow-x-auto overflow-y-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-sm max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
          <thead className="sticky top-0 z-10 bg-floating border-b border-border">
            <tr>
              {sortableColumns.map(({ key, label }, idx) => (
                <th
                  key={key}
                  scope="col"
                  aria-sort={sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-secondary whitespace-nowrap ${idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort(key)}
                    className="min-h-11 min-w-11 motion-safe:transition-all motion-safe:duration-base ease-in-out inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95"
                    aria-label={t('admin_sales_membership_report.auto_sortBy', { label })}
                    title={t('admin_sales_membership_report.auto_sortBy', { label })}
                    data-testid={`admin_sales-admin_sales-membership-report-click-map107-${idx}-1`}
                  >
                    {label}
                    {sortKey === key ? (
                      sortDir === 'asc' ? (
                        <ChevronUp size={18} strokeWidth={2} aria-hidden="true" className="text-text-primary" />
                      ) : (
                        <ChevronDown size={18} strokeWidth={2} aria-hidden="true" className="text-text-primary" />
                      )
                    ) : (
                      <ChevronsUpDown size={18} strokeWidth={2} aria-hidden="true" className="text-disabled" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedRows.map((row) => {
              const planLabel = String(row.plan ?? row.name ?? '');
              return (
                <tr key={row.id ?? row.plan ?? row.name} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="px-4 py-3 text-sm font-medium text-text-primary sticky start-0 bg-card border-e border-border">
                    <div className="flex items-center gap-2">
                      <Link
                        href={ADMIN_SALES_MEMBERSHIP_REPORT_ROUTES.planCatalogSearch(planLabel)}
                        className="inline-flex min-h-11 items-center hover:underline hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                        title={t('sales_membership_report.viewPlanTitle')}
                      >
                        {displayValue(row.plan ?? row.name)}
                      </Link>
                      <CopyButton text={planLabel} label={t('sales_membership_report.copyPlan')} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums text-secondary whitespace-nowrap">
                    <span>{AdminSalesFormatCurrency(row.receivable ?? 0, row.currencyCode, locale)}</span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums font-medium text-success-text whitespace-nowrap">
                    <span>{AdminSalesFormatCurrency(row.received ?? 0, row.currencyCode, locale)}</span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums font-medium text-warning-text whitespace-nowrap">
                    <span>{AdminSalesFormatCurrency(row.remaining ?? 0, row.currencyCode, locale)}</span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums text-danger-text whitespace-nowrap">
                    <span>{row.refundAttributed === false ? 'N/A' : AdminSalesFormatCurrency(row.refund ?? 0, row.currencyCode, locale)}</span>
                  </td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-border bg-floating font-semibold">
              <td className="px-4 py-3 text-sm text-text-primary sticky start-0 bg-floating border-e border-border">
                {t('sales.admin_sales_membership_report.text_b25928c699')}
              </td>
              <td className="px-4 py-3 text-sm tabular-nums text-text-primary whitespace-nowrap">
                {membershipTotals.totalReceivable == null
                  ? displayValue(membershipTotals.totalReceivable)
                  : AdminSalesFormatCurrency(membershipTotals.totalReceivable, membershipTotals.currencyCode, locale)}
              </td>
              <td className="px-4 py-3 text-sm tabular-nums text-success-text whitespace-nowrap">
                {membershipTotals.totalReceived == null
                  ? displayValue(membershipTotals.totalReceived)
                  : AdminSalesFormatCurrency(membershipTotals.totalReceived, membershipTotals.currencyCode, locale)}
              </td>
              <td className="px-4 py-3 text-sm tabular-nums text-warning-text whitespace-nowrap">
                {membershipTotals.remaining == null
                  ? displayValue(membershipTotals.remaining)
                  : AdminSalesFormatCurrency(membershipTotals.remaining, membershipTotals.currencyCode, locale)}
              </td>
              <td className="px-4 py-3 text-sm tabular-nums text-danger-text whitespace-nowrap">
                {membershipTotals.refunds == null
                  ? displayValue(membershipTotals.refunds)
                  : AdminSalesFormatCurrency(membershipTotals.refunds, membershipTotals.currencyCode, locale)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
