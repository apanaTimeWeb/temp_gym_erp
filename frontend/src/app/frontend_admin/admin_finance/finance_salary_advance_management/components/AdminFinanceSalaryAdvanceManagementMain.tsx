"use client";
// RESPONSIBILITY: Client shell composing the confirmation provider, page header, and error-isolated salary advance sections.
// DATA FLOW: Server route entry → Main → ConfirmProvider + SectionErrorBoundary → KPIs & AdvanceTable.

import { useTranslations } from 'next-intl';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/feedback/AdminFinanceSalaryAdvanceManagementConfirmProvider';
import AdminFinanceSalaryAdvanceManagementSectionErrorBoundary from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/AdminFinanceSalaryAdvanceManagementSectionErrorBoundary';
import AdminFinanceSalaryAdvanceManagementKPIs from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/kpis/AdminFinanceSalaryAdvanceManagementKPIs';
import AdminFinanceSalaryAdvanceManagementPendingPanel from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/pending_requests/AdminFinanceSalaryAdvanceManagementPendingPanel';
import AdminFinanceSalaryAdvanceManagementAdvanceTable from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/advance_table/AdminFinanceSalaryAdvanceManagementAdvanceTable';

export default function AdminFinanceSalaryAdvanceManagementMain() {
  const t = useTranslations();
  return (
    <AdminNavigationLayoutConfirmProvider>
      <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
        <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
          <h1 className="relative text-page-title font-extrabold text-text-primary">{t('hr.admin_hr_tabs.tab_advance')}</h1>
        </header>
        <AdminFinanceSalaryAdvanceManagementSectionErrorBoundary sectionId="kpis">
          <AdminFinanceSalaryAdvanceManagementKPIs />
        </AdminFinanceSalaryAdvanceManagementSectionErrorBoundary>
        <AdminFinanceSalaryAdvanceManagementSectionErrorBoundary sectionId="pending-requests">
          <AdminFinanceSalaryAdvanceManagementPendingPanel />
        </AdminFinanceSalaryAdvanceManagementSectionErrorBoundary>
        <AdminFinanceSalaryAdvanceManagementSectionErrorBoundary sectionId="advance-table">
          <AdminFinanceSalaryAdvanceManagementAdvanceTable />
        </AdminFinanceSalaryAdvanceManagementSectionErrorBoundary>
      </main>
    </AdminNavigationLayoutConfirmProvider>
  );
}
