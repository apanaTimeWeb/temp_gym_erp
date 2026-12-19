// RESPONSIBILITY: Renders and orchestrates SuperadminBillingInvoicesMain for the owning Superadmin feature module; presentation stays free of direct API calls.
'use client';
/**
 * RESPONSIBILITY: React component SuperadminBillingInvoicesMain owned by the superadmin_billing_invoices feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: Imported hook APIs: useSuperadminBillingInvoicesManagementMain, useTranslations.
 * MODULE DEPENDENCIES: lucide-react, next-intl, @/components/ui/SearchableDropdown, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_aging_report/SuperadminBillingInvoicesManagementAgingReport, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_empty_state/SuperadminBillingInvoicesManagementEmptyState, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_header/SuperadminBillingInvoicesManagementHeader, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_log_payment_modal/SuperadminBillingInvoicesManagementLogPaymentModal, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_stats_bar/SuperadminBillingInvoicesManagementStatsBar, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_table/SuperadminBillingInvoicesManagementTable, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants, @/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementMain
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: Root orchestrator for the Invoices page. Composes child views from useSuperadminBillingInvoicesManagementMain.
import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import SuperadminBillingInvoicesAgingReport from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_aging_report/SuperadminBillingInvoicesManagementAgingReport';
import SuperadminBillingInvoicesHeader from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_header/SuperadminBillingInvoicesManagementHeader';
import SuperadminBillingInvoicesLogPaymentModal from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_log_payment_modal/SuperadminBillingInvoicesManagementLogPaymentModal';
import SuperadminBillingInvoicesStatsBar from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_stats_bar/SuperadminBillingInvoicesManagementStatsBar';
import SuperadminBillingInvoicesTable from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_table/SuperadminBillingInvoicesManagementTable';
import SuperadminBillingInvoicesManagementSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/SuperadminBillingInvoicesManagementSectionErrorBoundary';
import SuperadminPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/SuperadminBillingInvoicesManagementPageSuspenseSkeleton';
import { SUPERADMIN_BILLING_INVOICES_TAB_CODES, SUPERADMIN_INVOICE_STATUS_OPTIONS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { useSuperadminBillingInvoicesManagementMain } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementMain';



/**
 * @description Owns the SuperadminBillingInvoicesMain responsibility within the superadmin_role feature boundary.
 * @dependencies Delegates domain behavior to the feature-local dependencies imported by this file.
 * @state Keeps server state in TanStack Query and module UI state in the owning feature state layer where applicable.
 * @edge-cases Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminBillingInvoicesManagementMain() {
  const t = useTranslations('superadmin_billing_invoices');
  const { isPending, isDomainError, error, retryInvoices, invoices, filteredInvoices, filteredTenantsForDropdown, selectedGym, totalsByCurrency, search, setSearch, showAddModal, setShowAddModal, gymSearchTerm, setGymSearchTerm, isGymDropdownOpen, setIsGymDropdownOpen, handleSelectGym, isLoggingPayment, statusFilter, setStatusFilter, overdueCount, currentPage, pageLimit, setPage, setPageSize, total, activeTab, setActiveTab, handleSavePayment } = useSuperadminBillingInvoicesManagementMain();
  if (isPending) {
    return (
      <div data-testid="superadmin_billing_invoices-superadmin-invoices-main-page">
        <SuperadminPageSuspenseSkeleton />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 p-8 text-center rounded-xl border border-danger bg-danger-bg" role="alert" data-testid="superadmin_billing_invoices-main-error-state">
        <p className="text-sm font-medium text-danger-text">{isDomainError ? error : t('ui.invoice_list_error_retry')}</p>
        <button type="button" onClick={() => void retryInvoices()} className="min-h-11 rounded-lg bg-primary hover:bg-primary-hover px-4 py-2 font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors">
          {t('ui.try_again_d876a9fe')}
        </button>
      </div>
    );
  }
  return (<div className="relative space-y-6" data-testid="superadmin_billing_invoices-superadmin-invoices-main-page-ready">
    <SuperadminBillingInvoicesManagementSectionErrorBoundary>
      <SuperadminBillingInvoicesHeader onLogPaymentClick={() => setShowAddModal(true)}/>
    </SuperadminBillingInvoicesManagementSectionErrorBoundary>
    <SuperadminBillingInvoicesManagementSectionErrorBoundary>
      <SuperadminBillingInvoicesStatsBar totalsByCurrency={totalsByCurrency} overdueCount={overdueCount}/>
    </SuperadminBillingInvoicesManagementSectionErrorBoundary>
    <SuperadminBillingInvoicesManagementSectionErrorBoundary>
      <div className="relative bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col">
        <div className="flex flex-col items-center justify-between gap-4 border-b border-border bg-surface-zebra p-4 md:flex-row">
          <div className="flex w-full rounded-xl border border-border bg-input p-1 md:w-auto gap-1">
            <button type="button" onClick={() => setActiveTab(SUPERADMIN_BILLING_INVOICES_TAB_CODES.ALL)} aria-current={activeTab === SUPERADMIN_BILLING_INVOICES_TAB_CODES.ALL ? 'page' : undefined} className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium motion-safe:transition-all md:flex-none cursor-pointer ${activeTab === SUPERADMIN_BILLING_INVOICES_TAB_CODES.ALL ? 'bg-primary-subtle text-primary-text border border-primary font-semibold shadow-card' : 'border border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11`} data-testid="superadmin_billing_invoices-superadmin-invoices-main-invoices-main-all-invoices">{t('ui.all_invoices_cf44752e')}</button>
            <button type="button" onClick={() => setActiveTab(SUPERADMIN_BILLING_INVOICES_TAB_CODES.AGING)} aria-current={activeTab === SUPERADMIN_BILLING_INVOICES_TAB_CODES.AGING ? 'page' : undefined} className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium motion-safe:transition-all md:flex-none cursor-pointer ${activeTab === SUPERADMIN_BILLING_INVOICES_TAB_CODES.AGING ? 'bg-primary-subtle text-primary-text border border-primary font-semibold shadow-card' : 'border border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11`} data-testid="superadmin_billing_invoices-superadmin-invoices-main-invoices-main-aging-report">{t('ui.aging_report_76e9c1a4')}</button>
          </div>
        </div>
        {activeTab === SUPERADMIN_BILLING_INVOICES_TAB_CODES.AGING ? <SuperadminBillingInvoicesAgingReport invoices={invoices}/> : <>
          <div className="p-4 border-b border-border bg-card flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:flex-wrap flex-1 min-w-0">
              <div className="relative w-full sm:w-72 min-w-0">
                <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true"/>
                <label htmlFor="superadmin-invoices-search" className="sr-only">{t('ui.search_by_invoice_id_or_gym_name_26bd2806')}</label>
                <input
                  id="superadmin-invoices-search"
                  type="search"
                  placeholder={t('ui.search_by_invoice_id_or_gym_name_50f3a18b')}
                  className="w-full ps-10 pe-10 py-2 bg-input border border-border-input rounded-xl text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus min-h-11"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  data-testid="superadmin_billing_invoices-superadmin-invoices-main-main-superadmin-invoices-search"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute end-1 top-1/2 -translate-y-1/2 text-text-secondary hover:text-primary-text min-h-11 min-w-11 inline-flex items-center justify-center rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                    aria-label={t('ui.clear_search')}
                  >
                    <X size={18} strokeWidth={2} />
                  </button>
                )}
              </div>
              <div className="w-full sm:w-44 rounded-xl bg-input">
                <SearchableDropdown
                  data-testid="superadmin_billing_invoices-superadmin-invoices-main-status-filter"
                  options={SUPERADMIN_INVOICE_STATUS_OPTIONS.map((option) => ({ label: t(option.labelKey), value: option.value }))}
                  value={statusFilter || ''}
                  onChange={(val) => setStatusFilter(val ? String(val) : null)}
                  className="border-border bg-transparent"
                />
              </div>
              {(Boolean(search) || Boolean(statusFilter)) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter(null);
                  }}
                  className="min-h-11 text-xs text-text-secondary hover:text-danger-text font-semibold px-3 py-2 rounded-lg border border-border hover:bg-input motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {t('ui.clear_all_filters')}
                </button>
              )}
            </div>
          </div>
          <SuperadminBillingInvoicesTable onLogPaymentClick={() => setShowAddModal(true)} invoices={filteredInvoices} currentPage={currentPage} totalPages={Math.ceil(total / pageLimit) || 1} onPageChange={setPage} total={total} pageSize={pageLimit} onPageSizeChange={setPageSize}/>
        </>}
      </div>
    </SuperadminBillingInvoicesManagementSectionErrorBoundary>
    {showAddModal ? <SuperadminBillingInvoicesLogPaymentModal onClose={() => setShowAddModal(false)} selectedGym={selectedGym} isGymDropdownOpen={isGymDropdownOpen} setIsGymDropdownOpen={setIsGymDropdownOpen} gymSearchTerm={gymSearchTerm} setGymSearchTerm={setGymSearchTerm} filteredTenantsForDropdown={filteredTenantsForDropdown} handleSelectGym={handleSelectGym} onSave={handleSavePayment} isSaving={isLoggingPayment}/> : null}
  </div>);
}
