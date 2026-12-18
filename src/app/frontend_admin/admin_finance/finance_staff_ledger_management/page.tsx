"use client";
import { useTranslations } from 'next-intl';
// Route entry for Admin Finance Ledger. Workflow logic stays inside this autonomous leaf.
import AdminFinanceStaffLedgerManagementKPIs from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/components/kpis/AdminFinanceStaffLedgerManagementKPIs';
import AdminFinanceStaffLedgerManagementLedgerTable from '@/app/frontend_admin/admin_finance/finance_staff_ledger_management/components/ledger_table/AdminFinanceStaffLedgerManagementLedgerTable';

export default function AdminFinanceStaffLedgerManagementLedgerPage() {
  const t = useTranslations();
  return <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
    <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-warning to-transparent" />
      <h1 className="relative text-page-title font-extrabold text-text-primary">{t('hr.admin_hr_tabs.tab_ledger')}</h1>
    </header>
      <AdminFinanceStaffLedgerManagementKPIs />
      <AdminFinanceStaffLedgerManagementLedgerTable />
  </main>;
}
