"use client";
// RESPONSIBILITY: Client workspace container for Profit & Loss Report with filters, exports, and section-isolated report view.
// DATA FLOW: branch reference + date filter + report logic -> controls and P&L report inside ErrorBoundary.

import { useTranslations } from 'next-intl';
import { Download, Loader2 } from 'lucide-react';
import AdminFinanceProfitAndLossReportPnL from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/pnl/AdminFinanceProfitAndLossReportPnL';
import { AdminFinanceProfitAndLossReportDateFilterDropdown } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/date_filter/AdminFinanceProfitAndLossReportDateFilterDropdown';
import { AdminFinanceProfitAndLossReportSearchableDropdown } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/searchable_dropdown/AdminFinanceProfitAndLossReportSearchableDropdown';
import { AdminFinanceProfitAndLossReportSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/components/shell/AdminFinanceProfitAndLossReportSectionErrorBoundary';
import { useAdminFinanceProfitAndLossReportBranchReference } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportBranchReference';
import { useAdminFinanceProfitAndLossReportStore } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/state/useAdminFinanceProfitAndLossReportStore';
import { useAdminFinanceProfitAndLossReportLogic } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/hooks/useAdminFinanceProfitAndLossReportLogic';
import { EXPORT_FORMAT_OPTIONS } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/constants/AdminFinanceProfitAndLossReportConstants';
import type { AdminFinanceProfitAndLossReportBranchReference } from '@/app/frontend_admin/admin_finance/finance_profit_and_loss_report/types/AdminFinanceProfitAndLossReportBranchReferenceTypes';

export default function AdminFinanceProfitAndLossReportMain() {
  const t = useTranslations();
  const { selectedGymId, setSelectedGymId } = useAdminFinanceProfitAndLossReportStore();
  const { data: branches = [], isPending: branchesPending, isError: branchesError, refetch: retryBranches } = useAdminFinanceProfitAndLossReportBranchReference();
  const { exportStatus, handleExport, isDateRangeValid, retryReport } = useAdminFinanceProfitAndLossReportLogic();
  const options = [
    { value: 'all', label: t('reports.AdminAuditRepair.allGyms') },
    ...(branches as AdminFinanceProfitAndLossReportBranchReference[]).map((b) => ({ value: b.id, label: b.name })),
  ];

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-success via-warning to-transparent" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('reports.static.p_l')}</h1>
      </header>
      <section className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 rounded-xl border border-border bg-card p-4" aria-label={t('reports.admin_finance_profit_and_loss_report.accessibility.filters')}>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-52">
            <AdminFinanceProfitAndLossReportSearchableDropdown
              disabled={branchesPending || branchesError}
              options={options}
              value={selectedGymId}
              onChange={(value) => setSelectedGymId(String(value))}
              placeholder={t('reports.admin_reports_main.text_1ea6687cfe')}
              testId="admin-reports-scope-branch"
            />
          </div>
          <AdminFinanceProfitAndLossReportDateFilterDropdown />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {EXPORT_FORMAT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => { void handleExport(option.value); }}
              disabled={exportStatus === 'pending' || !isDateRangeValid}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-border bg-input px-4 py-2 text-sm font-medium text-text-primary whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
              data-testid={`admin-reports-export-${option.value}`}
            >
              {exportStatus === 'pending' ? <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
              {t(option.value === 'pdf' ? 'reports.AdminReportsMain.exportPdf' : 'reports.AdminReportsMain.exportCsv')}
            </button>
          ))}
        </div>
      </section>
      {branchesPending && <p role="status" className="text-sm text-secondary">{t('reports.admin_reports_main.loadingSection')}</p>}
      {branchesError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border border-danger bg-danger-bg p-3 text-danger-text">
          <span>{t('reports.admin_reports_main.loadError')}</span>
          <button
            type="button"
            onClick={() => { void retryBranches(); }}
            className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          >
            {t('reports.admin_reports_main.retry')}
          </button>
        </div>
      )}
      {!isDateRangeValid && <p role="alert" className="rounded-lg border border-warning bg-warning-bg p-3 text-warning-text">{t('reports.admin_reports_main.dateRangeInvalid')}</p>}
      <section aria-label={t('reports.admin_finance_profit_and_loss_report.accessibility.data')}>
        <AdminFinanceProfitAndLossReportSectionErrorBoundary sectionId="pnl-report" onRetry={() => void retryReport()}>
          <AdminFinanceProfitAndLossReportPnL />
        </AdminFinanceProfitAndLossReportSectionErrorBoundary>
      </section>
    </main>
  );
}
