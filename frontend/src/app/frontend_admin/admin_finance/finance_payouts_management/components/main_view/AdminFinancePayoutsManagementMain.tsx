"use client";
// RESPONSIBILITY: Main client workspace for Payouts with semantic landmark, heading, and section-level error isolation.
// DATA FLOW: useAdminPayoutsLogic -> isolated KPIs, tab switcher, and active Summary/P&L statement table.

import { useTranslations } from 'next-intl';
import AdminPayoutsKPIs from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/kpis/AdminFinancePayoutsManagementKPIs';
import AdminPayoutsTabs from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/tabs/AdminFinancePayoutsManagementTabs';
import AdminPayoutsSummaryTable from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/summary_table/AdminFinancePayoutsManagementSummaryTable';
import AdminPayoutsPnLStatement from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/pnl_statement/AdminFinancePayoutsManagementPnLStatement';
import { AdminFinancePayoutsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payouts_management/components/shell/AdminFinancePayoutsManagementSectionErrorBoundary';
import { PAYOUT_TAB_OPTIONS } from '@/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants';
import { useAdminPayoutsLogic } from '@/app/frontend_admin/admin_finance/finance_payouts_management/hooks/useAdminFinancePayoutsManagementLogic';

export default function AdminFinancePayoutsManagementMain() {
  const t = useTranslations('admin_finance_payouts_management');
  const { activeTab, retryKpis, retryPayouts, retryPnl } = useAdminPayoutsLogic();
  const isSummaryTab = activeTab === PAYOUT_TAB_OPTIONS[0].id;

  return (
    <main className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">
        <header>
          <h1 className="text-2xl font-bold text-text-primary">{t('main.title')}</h1>
        </header>
        <AdminFinancePayoutsManagementSectionErrorBoundary sectionId="kpis" onRetry={() => void retryKpis()}>
          <AdminPayoutsKPIs />
        </AdminFinancePayoutsManagementSectionErrorBoundary>
        <AdminPayoutsTabs />
        {isSummaryTab ? (
          <AdminFinancePayoutsManagementSectionErrorBoundary sectionId="summary-table" onRetry={() => void retryPayouts()}>
            <AdminPayoutsSummaryTable />
          </AdminFinancePayoutsManagementSectionErrorBoundary>
        ) : (
          <AdminFinancePayoutsManagementSectionErrorBoundary sectionId="pnl-statement" onRetry={() => void retryPnl()}>
            <AdminPayoutsPnLStatement />
          </AdminFinancePayoutsManagementSectionErrorBoundary>
        )}
      </div>
    </main>
  );
}
