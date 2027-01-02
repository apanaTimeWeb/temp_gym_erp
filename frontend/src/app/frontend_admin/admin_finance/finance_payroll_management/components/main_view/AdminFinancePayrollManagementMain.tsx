"use client";
// RESPONSIBILITY: Client workspace container for Finance Payroll with confirmation provider and section-isolated boundaries.
// DATA FLOW: ConfirmProvider -> KPIs, PayrollTable, PayrollModal, and PaymentModal inside independent ErrorBoundaries.

import { useTranslations } from 'next-intl';
import AdminFinancePayrollManagementKPIs from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/kpis/AdminFinancePayrollManagementKPIs';
import AdminFinancePayrollManagementPayrollTable from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_table/AdminFinancePayrollManagementPayrollTable';
import AdminFinancePayrollManagementPayrollModal from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payroll_modal/AdminFinancePayrollManagementPayrollModal';
import AdminFinancePayrollManagementPaymentModal from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/payment_modal/AdminFinancePayrollManagementPaymentModal';
import AdminFinancePayrollManagementReverseModal from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/reverse_modal/AdminFinancePayrollManagementReverseModal';
import { AdminNavigationLayoutConfirmProvider as AdminFinancePayrollManagementConfirmProvider } from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/feedback/AdminFinancePayrollManagementConfirmProvider';
import { AdminFinancePayrollManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payroll_management/components/shell/AdminFinancePayrollManagementSectionErrorBoundary';

function AdminFinancePayrollManagementPageContent() {
  const t = useTranslations();
  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <header>
        <h1 className="text-2xl font-bold">{t('hr.admin_hr_tabs.tab_payroll')}</h1>
      </header>
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="kpis">
        <AdminFinancePayrollManagementKPIs />
      </AdminFinancePayrollManagementSectionErrorBoundary>
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="payroll-table">
        <AdminFinancePayrollManagementPayrollTable />
      </AdminFinancePayrollManagementSectionErrorBoundary>
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="payroll-modal">
        <AdminFinancePayrollManagementPayrollModal />
      </AdminFinancePayrollManagementSectionErrorBoundary>
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="payment-modal">
        <AdminFinancePayrollManagementPaymentModal />
      </AdminFinancePayrollManagementSectionErrorBoundary>
      <AdminFinancePayrollManagementSectionErrorBoundary sectionId="reverse-modal">
        <AdminFinancePayrollManagementReverseModal />
      </AdminFinancePayrollManagementSectionErrorBoundary>
    </main>
  );
}

export default function AdminFinancePayrollManagementMain() {
  return (
    <AdminFinancePayrollManagementConfirmProvider>
      <AdminFinancePayrollManagementPageContent />
    </AdminFinancePayrollManagementConfirmProvider>
  );
}
