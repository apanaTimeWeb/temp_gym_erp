"use client";
// RESPONSIBILITY: Renders the sortable branch-wise P&L comparison table with
// DATA FLOW: feature data/state and user input → AdminFinanceBranchProfitAndLossTable → accessible UI/events routed to owning hooks (admin_finance/finance_branch_profit_and_loss/components/table/AdminFinanceBranchProfitAndLossTable.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Fragment } from 'react';
// clickable row expansion. Handles sorting indicators and inline breakdown toggle.

import { ChevronRight } from 'lucide-react';
import { PNL_TABLE_HEADERS, PNL_STATUS_CONFIG } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/constants/AdminFinanceBranchProfitAndLossConstants';
import { ADMIN_FINANCE_PNL_ROUTES } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/config/admin_finance_branch_profit_and_loss.url_config';
import { AdminFinanceFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossFormatCurrency';
import { formatPercent1dp } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/utils/AdminFinanceBranchProfitAndLossFormatters';
import AdminFinancePnlRowBreakdown from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/breakdown/AdminFinanceBranchProfitAndLossRowBreakdown';
import AdminFinancePnlTableSortIcon from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/table/AdminFinanceBranchProfitAndLossTableSortIcon';
import AdminFinancePnlEmptyState from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/components/empty_state/AdminFinanceBranchProfitAndLossEmptyState';
import type { PnlSortKey } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/types/AdminFinanceBranchProfitAndLossTypes';

import type { AdminFinancePnlTableProps } from '@/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/types/AdminFinanceBranchProfitAndLossTablePropsTypes';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 8;
const TOTAL_COLS = TABLE_COLUMN_COUNT;

/**
 * AdminFinanceBranchProfitAndLossTable renders the admin finance pnl table UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinanceBranchProfitAndLossTable: Renders the sortable branch-wise P&L comparison table with
 * @dependencies Consumes AdminFinanceConstants, AdminFinanceFormatCurrency, AdminFinanceFormatters, AdminFinancePnlRowBreakdown, AdminFinancePnlTableSortIcon.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinanceBranchProfitAndLossTable({
  data,
  sortKey,
  sortDir,
  onSort,
  expandedBranchId,
  onToggleExpand,
  statusFilter,
  onResetFilter,
}: AdminFinancePnlTableProps) {
  const locale = useLocale();
  const t = useTranslations();
  const validCodes = data
    .map((branch) => branch.currency)
    .filter((code): code is string => typeof code === 'string' && /^[A-Z]{3}$/.test(code));
  const uniqueCodes = new Set(validCodes);
  const footerCurrency = uniqueCodes.size === 1 && validCodes.length === data.length ? validCodes[0] : undefined;

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
      <div className="md:max-h-160 md:overflow-auto">
        <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse">
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border">
              {PNL_TABLE_HEADERS.map((h, __testIdIndex50) => (
                <th
                  key={h.key}
                  className={`px-4 py-3 text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                    __testIdIndex50 === 0 ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border' : ''
                  }`}
                  aria-sort={h.sortable && sortKey === h.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                 data-testid={`admin_finance-admin_finance-pnl-table-header-map50-${__testIdIndex50}`}>
                  {h.sortable ? (
                    <button type="button" onClick={() => onSort(h.key as PnlSortKey)} className="inline-flex min-h-11 items-center gap-1.5 rounded text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page" data-testid="finance-pnl-report-finance-pnl-report-table-on-sort">
                      {t(h.labelKey)}
                      <AdminFinancePnlTableSortIcon column={h.key} sortKey={sortKey} sortDir={sortDir} />
                    </button>
                  ) : <span>{t(h.labelKey)}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.length === 0 ? (
              <AdminFinancePnlEmptyState statusFilter={statusFilter} onReset={onResetFilter} />
            ) : (
              data.map((branch , __testIdIndex77) => {
                const isExpanded = expandedBranchId === branch.branchId;
                const detailsId = `admin-finance-pnl-breakdown-${encodeURIComponent(branch.branchId)}`;
                const statusCfg = PNL_STATUS_CONFIG[branch.status];
                const profitColor = branch.netProfit >= 0 ? 'text-success-text' : 'text-danger-text';
                const momColor = branch.momDelta > 0 ? 'text-success-text' : branch.momDelta < 0 ? 'text-danger-text' : 'text-secondary';

                return (
                  <Fragment key={branch.branchId}>
                    <tr
                      className={`group motion-safe:transition-colors motion-safe:duration-base ${
                        isExpanded ? 'bg-surface-highlight' : 'hover:bg-surface-hover'
                      }`}
                     data-testid={`admin_finance-admin_finance-pnl-table-row-map77-${__testIdIndex77}`}>

                      {/* Branch Name */}
                      <td data-label={t('finance.static.branch')} className="max-md:static md:sticky md:start-0 bg-card md:border-e md:border-border px-4 py-3.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary-text text-xs font-bold shrink-0">
                            {branch.branchName.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={ADMIN_FINANCE_PNL_ROUTES.gymBranchDirectory(branch.branchName)}
                                className="text-sm font-semibold text-text-primary truncate hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                                title={t('finance.AdminFinancePnlTable.viewInDirectory', { branch: branch.branchName })}
                              >
                                {branch.branchName}
                              </Link>
                              <CopyButton text={branch.branchName} label={branch.branchName} />
                            </div>
                            <p className="text-xs text-secondary truncate">{branch.location}</p>
                          </div>
                        </div>
                      </td>

                      {/* Revenue */}
                      <td data-label={t('finance.static.revenue')} className="px-4 py-3.5 text-sm font-medium text-success-text md:text-end tabular-nums">
                        {AdminFinanceFormatCurrency(branch.revenue, branch.currency, locale)}
                      </td>

                      {/* Expenses */}
                      <td data-label={t('finance.static.expenses')} className="px-4 py-3.5 text-sm font-medium text-danger-text md:text-end tabular-nums">
                        {AdminFinanceFormatCurrency(branch.expenses, branch.currency, locale)}
                      </td>

                      {/* Net Profit */}
                      <td data-label={t('finance.static.net_profit')} className={`px-4 py-3.5 text-sm font-bold md:text-end tabular-nums ${profitColor}`}>
                        {AdminFinanceFormatCurrency(branch.netProfit, branch.currency, locale)}
                      </td>

                      {/* Margin % */}
                      <td data-label={t('finance.static.margin')} className={`px-4 py-3.5 text-sm font-semibold md:text-end tabular-nums ${profitColor}`}>
                        {formatPercent1dp(branch.marginPct, locale)}%
                      </td>

                      {/* MoM Delta */}
                      <td data-label={t('finance.static.mom')} className={`px-4 py-3.5 text-xs font-semibold md:text-end tabular-nums ${momColor}`}>
                        {branch.momDelta > 0 ? '+' : ''}{formatPercent1dp(branch.momDelta, locale)}%
                      </td>

                      {/* Status Badge */}
                      <td data-label={t('finance.static.status')} className="px-4 py-3.5">
                        <span className={`inline-flex w-fit items-center px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${statusCfg.bgClass} ${statusCfg.textClass}`} data-testid="finance-pnl-report-finance-pnl-report-table-status-badge">
                          {t(statusCfg.labelKey)}
                        </span>
                      </td>

                      {/* Expand Toggle */}
                      <td data-label="" className="px-4 py-3.5 md:text-end">
                        <button
                          type="button"
                          onClick={() => onToggleExpand(branch.branchId)}
                          aria-expanded={isExpanded}
                          aria-controls={isExpanded ? detailsId : undefined}
                          aria-label={`${t(isExpanded ? 'finance.AdminFinancePnlTable.collapseBranch' : 'finance.AdminFinancePnlTable.expandBranch')} — ${branch.branchName}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                          data-testid={`admin_finance-admin_finance-pnl-table-expand-${branch.branchId}`}
                        >
                          <ChevronRight size={18} aria-hidden="true" strokeWidth={2} className={`text-secondary motion-safe:transition-transform motion-safe:duration-base ${isExpanded ? 'rotate-90' : 'rtl:rotate-180'}`} />
                        </button>
                      </td>
                    </tr>

                    {/* Inline Breakdown Row */}
                    {isExpanded && (
                      <AdminFinancePnlRowBreakdown
                        branch={branch}
                        colSpan={TOTAL_COLS}
                        detailsId={detailsId}
                      />
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>

          {/* Desktop Footer Totals Row */}
          {data.length > 0 && (
            <tfoot className="hidden md:table-footer-group">
              <tr className="bg-floating border-t-2 border-border">
                <td className="px-4 py-3 text-xs font-bold text-secondary uppercase tracking-wider">
                  {new Intl.NumberFormat(locale).format(data.length)} {t('finance.AdminFinancePnlTable.text_1627510b24')} {t('finance.AdminFinancePnlTable.text_b25928c699')}</td>
                <td className="px-4 py-3 text-sm font-bold text-success-text text-end tabular-nums">
                  {AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.revenue, 0), footerCurrency, locale)}
                </td>
                <td className="px-4 py-3 text-sm font-bold text-danger-text text-end tabular-nums">
                  {AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.expenses, 0), footerCurrency, locale)}
                </td>
                <td className={`px-4 py-3 text-sm font-bold text-end tabular-nums ${
                  data.reduce((s, b) => s + b.netProfit, 0) >= 0 ? 'text-success-text' : 'text-danger-text'
                }`}>
                  {AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.netProfit, 0), footerCurrency, locale)}
                </td>
                <td className="px-4 py-3 text-xs text-secondary text-end" colSpan={4}>
                  {t('finance.AdminFinancePnlTable.text_a0c2a342bf')}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {/* Mobile Stacked Totals Summary */}
      {data.length > 0 && (
        <div className="md:hidden bg-floating border-t-2 border-border p-4 space-y-2 text-sm">
          <p className="text-xs font-bold text-secondary uppercase tracking-wider">
            {new Intl.NumberFormat(locale).format(data.length)} {t('finance.AdminFinancePnlTable.text_1627510b24')} {t('finance.AdminFinancePnlTable.text_b25928c699')}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-secondary uppercase">{t('finance.static.revenue')}</span>
            <span className="font-bold text-success-text tabular-nums">{AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.revenue, 0), footerCurrency, locale)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-secondary uppercase">{t('finance.static.expenses')}</span>
            <span className="font-bold text-danger-text tabular-nums">{AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.expenses, 0), footerCurrency, locale)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-secondary uppercase">{t('finance.static.net_profit')}</span>
            <span className={`font-bold tabular-nums ${data.reduce((s, b) => s + b.netProfit, 0) >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
              {AdminFinanceFormatCurrency(data.reduce((s, b) => s + b.netProfit, 0), footerCurrency, locale)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
