"use client";
// RESPONSIBILITY: Root client orchestrator for Finance Expenses; assembles layout, date filter, error banner, and section-isolated KPIs, breakdown, and table.
// DATA FLOW: page.tsx -> AdminFinanceExpensesMain -> useAdminFinanceLogic -> KPIs / RevenueByMethod / ExpensesTable (admin_finance/finance_expenses/components/main_view/AdminFinanceExpensesMain.tsx)

import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminFinanceOverviewDateFilterDropdown } from '@/app/frontend_admin/admin_finance/finance_expenses/components/date_filter/AdminFinanceExpensesDateFilterDropdown';
import AdminFinanceOverviewExpensesTable from '@/app/frontend_admin/admin_finance/finance_expenses/components/expenses_table/AdminFinanceExpensesExpensesTable';
import AdminFinanceOverviewKPIs from '@/app/frontend_admin/admin_finance/finance_expenses/components/kpis/AdminFinanceExpensesKPIs';
import AdminFinanceOverviewRevenueByMethod from '@/app/frontend_admin/admin_finance/finance_expenses/components/revenue_by_method/AdminFinanceExpensesRevenueByMethod';
import { AdminFinanceExpensesSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_expenses/components/shell/AdminFinanceExpensesSectionErrorBoundary';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic';

/**
 * Orchestrates the Finance Expenses route view with section-level error isolation and safe localized error recovery.
 * @dependencies Uses useAdminFinanceLogic and single-segment `admin_finance_expenses` / `finance` namespaces.
 * @edge-case Keeps controls accessible when one section throws; preserves existing refresh and retry behaviors.
 */
export default function AdminFinanceExpensesMain() {
  const t = useTranslations();
  const { isError, error, loadAll } = useAdminFinanceLogic();

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('finance.admin_finance_tabs.expenses')}</h1>
        <AdminFinanceOverviewDateFilterDropdown />
      </header>
      {isError && (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 text-danger-text">
          <p>{error || t('finance.admin_finance_tabs.financeLoadError')}</p>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="mt-2 min-h-11 min-w-11 rounded-lg border border-danger bg-card px-4 font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          >
            {t('finance.admin_finance_tabs.retry')}
          </button>
        </div>
      )}
      <AdminFinanceExpensesSectionErrorBoundary sectionId="kpis">
        <AdminFinanceOverviewKPIs />
      </AdminFinanceExpensesSectionErrorBoundary>
      <AdminFinanceExpensesSectionErrorBoundary sectionId="revenue_by_method">
        <AdminFinanceOverviewRevenueByMethod />
      </AdminFinanceExpensesSectionErrorBoundary>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          aria-label={t('finance.admin_finance_tabs.text_1e5fcf297b')}
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <AdminFinanceExpensesSectionErrorBoundary sectionId="expenses_table">
        <section aria-label={t('finance.admin_finance_expenses.accessibility.data')}>
          <AdminFinanceOverviewExpensesTable />
        </section>
      </AdminFinanceExpensesSectionErrorBoundary>
    </main>
  );
}
