"use client";
import { useTranslations } from 'next-intl';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/feedback/AdminFinanceSalaryAdvanceManagementConfirmProvider';

// Route entry for Admin Finance Advance. Workflow logic stays inside this autonomous leaf.
import AdminFinanceSalaryAdvanceManagementKPIs from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/kpis/AdminFinanceSalaryAdvanceManagementKPIs';
import AdminFinanceSalaryAdvanceManagementAdvanceTable from '@/app/frontend_admin/admin_finance/finance_salary_advance_management/components/advance_table/AdminFinanceSalaryAdvanceManagementAdvanceTable';

export default function AdminFinanceSalaryAdvanceManagementAdvancePage() {
  const t = useTranslations();
  return <AdminNavigationLayoutConfirmProvider><main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
    <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
      <h1 className="relative text-page-title font-extrabold text-text-primary">{t('hr.admin_hr_tabs.tab_advance')}</h1>
    </header>
      <AdminFinanceSalaryAdvanceManagementKPIs />
      <AdminFinanceSalaryAdvanceManagementAdvanceTable />
  </main></AdminNavigationLayoutConfirmProvider>;
}
