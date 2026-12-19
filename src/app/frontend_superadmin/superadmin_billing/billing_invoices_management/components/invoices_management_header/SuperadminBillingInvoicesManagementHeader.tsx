// RESPONSIBILITY: Renders/orchestrates SuperadminBillingInvoicesHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { Plus, ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SuperadminBillingInvoicesManagementDateFilterDropdown } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_forms_and_filters/SuperadminBillingInvoicesManagementDateFilterDropdown';
import { useSuperadminBillingInvoicesManagementInvoiceActions } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementInvoiceActions';

import type { SuperadminBillingInvoicesHeaderProps } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management_header.types';

export default function SuperadminBillingInvoicesManagementHeader({ onLogPaymentClick }: SuperadminBillingInvoicesHeaderProps) {
  const t = useTranslations('superadmin_billing_invoices');
  const { exportInvoices, isExporting } = useSuperadminBillingInvoicesManagementInvoiceActions();
  const handleExportCSV = async () => { await exportInvoices(); };

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold text-text-primary">{t('ui.saas_revenue_amp_invoices_658922fe')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('ui.track_actual_payments_from_gym_owners_via_st_74241b46')}</p>
      </div>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
        <SuperadminBillingInvoicesManagementDateFilterDropdown />
        <button
          type="button"
          onClick={onLogPaymentClick}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-input hover:bg-surface-hover px-4 py-2 text-xs sm:text-sm font-semibold text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer w-full sm:w-auto"
          data-testid="superadmin_billing_invoices-superadmin-invoices-header-header-log-manual-payment"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.log_manual_payment_e15e5207')}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleExportCSV()}
          disabled={isExporting}
          aria-busy={isExporting}
          className="flex min-h-11 min-w-36 max-w-full items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs sm:text-sm font-semibold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-all motion-safe:active:scale-95 cursor-pointer w-full sm:w-auto"
          data-testid="superadmin_billing_invoices-superadmin-invoices-header-superadmin-invoices-header-button"
        >
          <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
          <span>{isExporting ? t('ui.exporting_6cf5a1d2') : t('ui.export_csv_0e36f4bc')}</span>
        </button>
      </div>
    </section>
  );
}
