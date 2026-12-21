"use client";
// RESPONSIBILITY: Client workspace container for Finance Payments with section-isolated error boundaries.
// DATA FLOW: useAdminFinanceLogic -> filters, KPIs, revenue chart, and payments table inside isolated boundaries.

import type { ChangeEvent } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AdminFinanceOverviewDateFilterDropdown } from '@/app/frontend_admin/admin_finance/finance_payments/components/date_filter/AdminFinancePaymentsDateFilterDropdown';
import AdminFinanceOverviewKPIs from '@/app/frontend_admin/admin_finance/finance_payments/components/kpis/AdminFinancePaymentsKPIs';
import AdminFinanceOverviewPaymentsTable from '@/app/frontend_admin/admin_finance/finance_payments/components/payments_table/AdminFinancePaymentsPaymentsTable';
import AdminFinanceOverviewRevenueByMethod from '@/app/frontend_admin/admin_finance/finance_payments/components/revenue_by_method/AdminFinancePaymentsRevenueByMethod';
import { AdminNavigationLayoutSearchableDropdown } from '@/app/frontend_admin/admin_finance/finance_payments/components/searchable_dropdown/AdminFinancePaymentsSearchableDropdown';
import { AdminFinancePaymentsSectionErrorBoundary } from '@/app/frontend_admin/admin_finance/finance_payments/components/shell/AdminFinancePaymentsSectionErrorBoundary';
import {
  FINANCE_PAYMENT_METHOD_OPTIONS,
  FINANCE_PAYMENT_STATUS_OPTIONS,
} from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';
import { useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsLogic';

export default function AdminFinancePaymentsMain() {
  const t = useTranslations();
  const { search, setSearch, methodFilter, setMethodFilter, statusFilter, setStatusFilter, isError, error, loadAll } =
    useAdminFinanceLogic();

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('finance.admin_finance_tabs.payments')}</h1>
        <AdminFinanceOverviewDateFilterDropdown />
      </header>
      {isError && (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 text-danger-text">
          <p>{error || t('finance.admin_finance_tabs.financeLoadError')}</p>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="mt-2 min-h-11 min-w-11 rounded-lg border border-danger px-4 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('finance.admin_finance_tabs.retry')}
          </button>
        </div>
      )}
      <AdminFinancePaymentsSectionErrorBoundary sectionId="kpis" onRetry={() => void loadAll()}>
        <AdminFinanceOverviewKPIs />
      </AdminFinancePaymentsSectionErrorBoundary>
      <AdminFinancePaymentsSectionErrorBoundary sectionId="revenue-by-method" onRetry={() => void loadAll()}>
        <AdminFinanceOverviewRevenueByMethod />
      </AdminFinancePaymentsSectionErrorBoundary>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-full sm:w-auto flex-1 sm:max-w-xs">
          <span className="absolute inset-y-0 start-3 flex items-center">
            <Search size={18} className="text-secondary" aria-hidden="true" />
          </span>
          <input
            aria-label={t('finance.admin_finance_tabs.text_3a82474c4f')}
            value={search}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            placeholder={t('finance.admin_finance_tabs.text_7e1f7a5cf9')}
            className="w-full min-h-11 rounded-lg border border-border-input bg-input ps-9 pe-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={FINANCE_PAYMENT_METHOD_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={methodFilter}
            onChange={(v) => setMethodFilter(String(v))}
            testId="admin-finance-method-filter"
          />
        </div>
        <div className="w-full sm:w-44">
          <AdminNavigationLayoutSearchableDropdown
            options={FINANCE_PAYMENT_STATUS_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            value={statusFilter}
            onChange={(v) => setStatusFilter(String(v))}
            testId="admin-finance-status-filter"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          aria-label={t('finance.admin_finance_tabs.text_1e5fcf297b')}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </div>
      <section aria-label={t('finance.admin_finance_payments.accessibility.data')}>
        <AdminFinancePaymentsSectionErrorBoundary sectionId="payments-table" onRetry={() => void loadAll()}>
          <AdminFinanceOverviewPaymentsTable />
        </AdminFinancePaymentsSectionErrorBoundary>
      </section>
    </main>
  );
}
