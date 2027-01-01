"use client";
// RESPONSIBILITY: Renders the Payroll summary report tab — staff count, total payroll, paid, pending, advances per gym.
// DATA FLOW: feature data/state and user input → AdminFinancePayrollReportPayroll → accessible UI/events routed to owning hooks (admin_finance/finance_payroll_report/components/payroll/AdminFinancePayrollReportPayroll.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { AdminFinancePayrollReportFormatCurrency } from '@/app/frontend_admin/admin_finance/finance_payroll_report/utils/AdminFinancePayrollReportFormatCurrency';
import { ADMIN_FINANCE_PAYROLL_REPORT_DEFAULT_CURRENCY_CODE } from '@/app/frontend_admin/admin_finance/finance_payroll_report/constants/AdminFinancePayrollReportConstants';
import { ADMIN_FINANCE_PAYROLL_REPORT_ROUTES } from '@/app/frontend_admin/admin_finance/finance_payroll_report/config/admin_finance_payroll_report.url_config';

import { useAdminFinancePayrollReportLogic } from '@/app/frontend_admin/admin_finance/finance_payroll_report/hooks/useAdminFinancePayrollReportLogic';
import AdminReportsSectionState from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/main_view/AdminFinancePayrollReportSectionState';
import { AdminFinancePayrollReportEmptyState as AdminReportsEmptyState } from '@/app/frontend_admin/admin_finance/finance_payroll_report/components/empty_state/AdminFinancePayrollReportEmptyState';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 7;

/**
 * AdminFinancePayrollReportPayroll renders the admin reports payroll UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminFinancePayrollReportPayroll: Renders the Payroll summary report tab — staff count, total payroll, paid, pending, advances per gym.
 * @dependencies Consumes AdminFinancePayrollReportFormatCurrency, useAdminFinancePayrollReportLogic, AdminReportsEmptyState.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
export default function AdminFinancePayrollReportPayroll() {
  const locale = useLocale();
  const t = useTranslations();

  const { reportData, status, retryReport } = useAdminFinancePayrollReportLogic();
  if (status !== 'success') return <AdminReportsSectionState status={status as 'pending' | 'success' | 'error'} onRetry={retryReport} />;
  if (!reportData) return null;

  const totalPayroll = reportData.payrollSummary.reduce((s: number, r) => s + r.totalPayroll, 0);
  const totalPaid = reportData.payrollSummary.reduce((s: number, r) => s + r.paid, 0);
  const totalPending = reportData.payrollSummary.reduce((s: number, r) => s + r.pending, 0);
  const totalAdvances = reportData.payrollSummary.reduce((s: number, r) => s + r.advances, 0);
  const distinctCurrencies = new Set(reportData.payrollSummary.map((r) => r.currency).filter((c): c is string => Boolean(c)));
  const summaryCurrency = distinctCurrencies.size === 1
    ? Array.from(distinctCurrencies)[0]!
    : ADMIN_FINANCE_PAYROLL_REPORT_DEFAULT_CURRENCY_CODE;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('reports.AdminAuditRepair.totalPayroll'), value: AdminFinancePayrollReportFormatCurrency(totalPayroll, summaryCurrency, locale), color: 'text-text-primary' },
          { label: t('reports.AdminAuditRepair.paid'), value: AdminFinancePayrollReportFormatCurrency(totalPaid, summaryCurrency, locale), color: 'text-success-text' },
          { label: t('reports.AdminAuditRepair.pending'), value: AdminFinancePayrollReportFormatCurrency(totalPending, summaryCurrency, locale), color: 'text-danger-text' },
          { label: t('reports.AdminAuditRepair.advances'), value: AdminFinancePayrollReportFormatCurrency(totalAdvances, summaryCurrency, locale), color: 'text-warning-text' },
        ].map(card => (
          <div key={card.label} className="bg-card rounded-xl border border-border p-4">
            <p className="text-xs font-medium text-secondary uppercase tracking-wider">{card.label}</p>
            <p className={`text-2xl font-bold mt-1 tabular-nums ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Payroll Table */}
      <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border bg-floating">
          <h2 className="text-base font-semibold text-text-primary">{t('reports.admin_finance_payroll_report.text_86bb288973')}</h2>
        </div>
        <div className="md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
            <thead className="sticky top-0 z-10 bg-floating">
              <tr className="border-b border-border">
                {['reports.AdminAuditRepair.gym', 'reports.AdminAuditRepair.staffCount', 'reports.AdminAuditRepair.totalPayroll', 'reports.AdminAuditRepair.paid', 'reports.AdminAuditRepair.pending', 'reports.AdminAuditRepair.advances', 'reports.AdminAuditRepair.status'].map((h, idx) => (
                  <th
                    key={h}
                    className={`px-5 py-3 text-start text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    }`}
                  >
                    {t(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reportData.payrollSummary.length === 0 ? (
                <tr><td colSpan={TABLE_COLUMN_COUNT}><AdminReportsEmptyState title={t('reports.admin_finance_payroll_report.text_9062d7cc94')} description={t('reports.admin_finance_payroll_report.auto_2a76b3d03a')} /></td></tr>
              ) : reportData.payrollSummary.map((row , __testIdIndex62) => {
                const rowCurrency = row.currency ?? ADMIN_FINANCE_PAYROLL_REPORT_DEFAULT_CURRENCY_CODE;
                return (
                <tr key={row.gymId} className="hover:bg-surface-hover motion-safe:transition-colors group">
                  <td className="max-md:static sticky start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-5 py-3 text-sm font-semibold text-text-primary whitespace-nowrap">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Link
                        href={`${ADMIN_FINANCE_PAYROLL_REPORT_ROUTES.branchesDirectory}?search=${encodeURIComponent(row.gymName)}`}
                        className="inline-flex md:min-h-11 items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                        title={t('reports.admin_finance_payroll_report.viewInBranchesDirectory', { gym: row.gymName })}
                      >
                        {row.gymName}
                      </Link>
                      <CopyButton text={row.gymName} label={row.gymName} />
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-text-primary tabular-nums whitespace-nowrap">{row.totalStaff}</td>
                  <td className="px-5 py-4 text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">{AdminFinancePayrollReportFormatCurrency(row.totalPayroll, rowCurrency, locale)}</td>
                  <td className="px-5 py-4 text-sm text-success-text tabular-nums whitespace-nowrap">{AdminFinancePayrollReportFormatCurrency(row.paid, rowCurrency, locale)}</td>
                  <td className="px-5 py-4 text-sm text-danger-text tabular-nums whitespace-nowrap">{AdminFinancePayrollReportFormatCurrency(row.pending, rowCurrency, locale)}</td>
                  <td className="px-5 py-4 text-sm text-warning-text tabular-nums whitespace-nowrap">{AdminFinancePayrollReportFormatCurrency(row.advances, rowCurrency, locale)}</td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {row.pending === 0
                      ? <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text" data-testid={`admin_reports-adminreportspayroll-status-1-map62-${__testIdIndex62}-1`}>{t('reports.admin_finance_payroll_report.text_3aab2cfaf7')}</span>
                      : <span className="inline-flex w-fit items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text" data-testid={`admin_reports-adminreportspayroll-status-2-map62-${__testIdIndex62}-2`}>{t('reports.admin_finance_payroll_report.text_96f608c16c')}</span>
                    }
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
