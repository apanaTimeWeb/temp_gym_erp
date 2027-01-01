"use client";
// RESPONSIBILITY: Renders the P&L (Profit & Loss) report tab — full breakdown per gym with margin indicators.
// DATA FLOW: feature data/state and user input → AdminFinanceProfitAndLossReportPnL → accessible UI/events routed to owning hooks (admin_finance/finance_profit_and_loss_report/components/pnl/AdminFinanceProfitAndLossReportPnL.tsx)

import { useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { AdminFinanceProfitAndLossReportFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportFormatCurrency';
import { formatPercent1dp } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/utils/AdminFinanceProfitAndLossReportFormatters';
import { ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/constants/AdminFinanceProfitAndLossReportConstants';
import { ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_ROUTES } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/config/admin_finance_profit_and_loss_report.url_config';

import { useAdminFinanceProfitAndLossReportLogic } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportLogic';
import AdminReportsSectionState from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/main_view/AdminFinanceProfitAndLossReportSectionState';
import { AdminFinanceProfitAndLossReportEmptyState as AdminReportsEmptyState } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/empty_state/AdminFinanceProfitAndLossReportEmptyState';
import AdminNavigationLayoutProgressBar from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/progress_bar/AdminFinanceProfitAndLossReportProgressBar';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 9;

/**
 * AdminFinanceProfitAndLossReportPnL renders the admin reports pn l UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinanceProfitAndLossReportPnL: Renders the P&L (Profit & Loss) report tab — full breakdown per gym with margin indicators.
 * @dependencies Consumes AdminFinanceProfitAndLossReportFormatCurrency, AdminReportsFormatters, useAdminFinanceProfitAndLossReportLogic, AdminReportsEmptyState, AdminNavigationLayoutProgressBar.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinanceProfitAndLossReportPnL() {
  const locale = useLocale();
  const t = useTranslations();

  const { reportData, status, retryReport } = useAdminFinanceProfitAndLossReportLogic();
  const totals = useMemo(() => {
    const rows = reportData?.pnlSummary ?? [];
    return rows.reduce(
      (acc, r) => ({
        revenue: acc.revenue + r.revenue,
        membershipRevenue: acc.membershipRevenue + r.membershipRevenue,
        storeRevenue: acc.storeRevenue + r.storeRevenue,
        staffCost: acc.staffCost + r.staffCost,
        operationalCost: acc.operationalCost + r.operationalCost,
        totalExpenses: acc.totalExpenses + r.totalExpenses,
        netProfit: acc.netProfit + r.netProfit,
      }),
      { revenue: 0, membershipRevenue: 0, storeRevenue: 0, staffCost: 0, operationalCost: 0, totalExpenses: 0, netProfit: 0 },
    );
  }, [reportData?.pnlSummary]);
  if (status !== 'success') return <AdminReportsSectionState status={status as 'pending' | 'success' | 'error'} onRetry={retryReport} />;
  if (!reportData) return null;
  const distinctCurrencies = new Set(reportData.pnlSummary.map((r) => r.currency).filter((c): c is string => Boolean(c)));
  const totalsCurrency = reportData.kpis.currency
    ?? (distinctCurrencies.size === 1 ? Array.from(distinctCurrencies)[0]! : ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_DEFAULT_CURRENCY_CODE);

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border bg-floating">
          <h2 className="text-base font-semibold text-text-primary">{t('reports.admin_finance_profit_and_loss_report.text_abc7e55ec9')}</h2>
          <p className="text-xs text-secondary mt-0.5">{t('reports.admin_finance_profit_and_loss_report.text_c51b793f71')}</p>
        </div>
        <div className="md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
            <thead className="sticky top-0 z-10 bg-floating">
              <tr className="border-b border-border">
                {['reports.AdminAuditRepair.gym', 'reports.AdminAuditRepair.totalRevenue', 'reports.AdminAuditRepair.membershipRevenue', 'reports.AdminAuditRepair.storeRevenue', 'reports.AdminAuditRepair.staffCost', 'reports.AdminAuditRepair.operationalCost', 'reports.AdminAuditRepair.totalExpenses', 'reports.AdminAuditRepair.netProfit', 'reports.AdminAuditRepair.margin'].map((h, idx) => (
                  <th
                    key={h}
                    className={`px-2.5 py-3 text-start text-xs font-semibold text-secondary uppercase tracking-wider leading-tight ${
                      idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border whitespace-nowrap' : ''
                    }`}
                  >
                    {t(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reportData.pnlSummary.length === 0 ? (
                <tr><td colSpan={TABLE_COLUMN_COUNT}><AdminReportsEmptyState title={t('reports.admin_finance_profit_and_loss_report.emptyTitle')} description={t('reports.admin_finance_profit_and_loss_report.emptyDescription')} /></td></tr>
              ) : reportData.pnlSummary.map((row) => {
                const rowCurrency = row.currency ?? totalsCurrency;
                return (
                <tr key={row.gymId} className="hover:bg-surface-hover motion-safe:transition-colors group">
                  <td className="max-md:static sticky start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-2.5 py-3 text-sm font-semibold text-text-primary whitespace-nowrap">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Link
                        href={`${ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_ROUTES.branchesDirectory}?search=${encodeURIComponent(row.gymName)}`}
                        className="inline-flex md:min-h-11 items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                        title={t('reports.admin_finance_profit_and_loss_report.viewInBranchesDirectory', { gym: row.gymName })}
                      >
                        {row.gymName}
                      </Link>
                      <CopyButton text={row.gymName} label={row.gymName} />
                    </div>
                  </td>
                  <td className="px-2.5 py-3 text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.revenue, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.membershipRevenue, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.storeRevenue, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.staffCost, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.operationalCost, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-semibold text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(row.totalExpenses, rowCurrency, locale)}</td>
                  <td className={`px-2.5 py-3 text-sm font-bold tabular-nums whitespace-nowrap ${row.netProfit < 0 ? 'text-danger-text' : 'text-success-text'}`}>{AdminFinanceProfitAndLossReportFormatCurrency(row.netProfit, rowCurrency, locale)}</td>
                  <td className="px-2.5 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <div className="w-10 shrink-0">
                        <AdminNavigationLayoutProgressBar value={row.profitMargin} label={t('reports.admin_finance_profit_and_loss_report.auto_profitMargin', { gym: row.gymName })} variant={row.profitMargin < 0 ? 'danger' : 'success'} />
                      </div>
                      <span className={`text-xs font-bold tabular-nums ${row.profitMargin >= 60 ? 'text-success-text' : row.profitMargin >= 40 ? 'text-warning-text' : 'text-danger-text'}`}>
                        {formatPercent1dp(row.profitMargin, locale)}%
                      </span>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
            {reportData.pnlSummary.length > 0 && (
              <tfoot className="hidden md:table-footer-group">
                <tr className="bg-floating border-t-2 border-border">
                  <td className="sticky start-0 bg-floating border-e border-border px-2.5 py-3 text-sm font-bold text-text-primary whitespace-nowrap">{t('reports.admin_finance_profit_and_loss_report.text_b25928c699')}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.revenue, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.membershipRevenue, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-text-primary tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.storeRevenue, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.staffCost, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.operationalCost, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3 text-sm font-bold text-danger-text tabular-nums whitespace-nowrap">{AdminFinanceProfitAndLossReportFormatCurrency(totals.totalExpenses, totalsCurrency, locale)}</td>
                  <td className={`px-2.5 py-3 text-sm font-bold tabular-nums whitespace-nowrap ${totals.netProfit < 0 ? 'text-danger-text' : 'text-success-text'}`}>{AdminFinanceProfitAndLossReportFormatCurrency(totals.netProfit, totalsCurrency, locale)}</td>
                  <td className="px-2.5 py-3" />
                </tr>
              </tfoot>
            )}
          </table>
          {reportData.pnlSummary.length > 0 && (
            <div className="md:hidden border-t-2 border-border bg-floating px-4 py-3 space-y-2">
              <p className="text-sm font-bold text-text-primary">{t('reports.admin_finance_profit_and_loss_report.text_b25928c699')}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.totalRevenue')}</dt>
                <dd className="font-bold text-text-primary tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.revenue, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.membershipRevenue')}</dt>
                <dd className="font-bold text-text-primary tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.membershipRevenue, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.storeRevenue')}</dt>
                <dd className="font-bold text-text-primary tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.storeRevenue, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.staffCost')}</dt>
                <dd className="font-bold text-danger-text tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.staffCost, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.operationalCost')}</dt>
                <dd className="font-bold text-danger-text tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.operationalCost, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.totalExpenses')}</dt>
                <dd className="font-bold text-danger-text tabular-nums">{AdminFinanceProfitAndLossReportFormatCurrency(totals.totalExpenses, totalsCurrency, locale)}</dd>
                <dt className="text-secondary uppercase font-semibold">{t('reports.AdminAuditRepair.netProfit')}</dt>
                <dd className={`font-bold tabular-nums ${totals.netProfit < 0 ? 'text-danger-text' : 'text-success-text'}`}>{AdminFinanceProfitAndLossReportFormatCurrency(totals.netProfit, totalsCurrency, locale)}</dd>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
