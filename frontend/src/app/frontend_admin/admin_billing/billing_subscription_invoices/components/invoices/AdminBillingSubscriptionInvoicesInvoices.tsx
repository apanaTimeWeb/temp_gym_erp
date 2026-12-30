"use client";
// RESPONSIBILITY: Renders paginated invoice history with feature-owned status mapping and demonstrable PDF actions.
// DATA FLOW: feature data/state and user input → AdminSubscriptionsManagementInvoices → accessible UI/events routed to owning hooks

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { CheckCircle, Clock, Download, FileText, RotateCcw, XCircle } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { CopyButton } from '@/components/ui/CopyButton';
import { ADMIN_SUBSCRIPTIONS_ROUTES } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/config/admin_billing_subscription_invoices.url_config';
import { formatDate } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesFormatters';
import { AdminSubscriptionsFormatCurrency } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesFormatCurrency';
import { isSafeAdminSubscriptionsInvoicePdfUrl } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/utils/AdminBillingSubscriptionInvoicesSafeInvoicePdfUrl';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/AdminBillingSubscriptionInvoicesPagination';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesLogic';
import { ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_STYLES, ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES as ADMIN_SUBSCRIPTIONS_INVOICE_STATUS } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants';
import { AdminSubscriptionsManagementEmptyState as AdminSubscriptionsEmptyState } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/empty_state/AdminBillingSubscriptionInvoicesEmptyState';
import type { InvoiceStatus } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/types/AdminBillingSubscriptionInvoicesTypes';

function renderInvoiceStatusIcon(status: InvoiceStatus) {
  if (status === ADMIN_SUBSCRIPTIONS_INVOICE_STATUS.PAID) return <CheckCircle size={18} aria-hidden="true" strokeWidth={2} />;
  if (status === ADMIN_SUBSCRIPTIONS_INVOICE_STATUS.PENDING) return <Clock size={18} aria-hidden="true" strokeWidth={2} />;
  if (status === ADMIN_SUBSCRIPTIONS_INVOICE_STATUS.FAILED) return <XCircle size={18} aria-hidden="true" strokeWidth={2} />;
  return <RotateCcw size={18} aria-hidden="true" strokeWidth={2} />;
}

export default function AdminSubscriptionsManagementInvoices() {
  const locale = useLocale();
  const t = useTranslations();

  const {
    invoices,
    currentInvoicePage,
    setCurrentInvoicePage,
    invoiceTotal,
    invoiceTotalPages,
    invoiceItemsPerPage,
    invoicesStatus,
    retryInvoices,
  } = useAdminSubscriptionsLogic();

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4 bg-floating">
        <div className="flex items-center gap-2">
          <FileText size={18} className="text-primary-text" aria-hidden="true" strokeWidth={2} />
          <h3 className="text-sm font-semibold text-text-primary">{t('subscriptions.admin_billing_subscription_invoices.text_50d038cf02')}</h3>
        </div>
        <span className="text-xs text-secondary tabular-nums">{invoiceTotal} {t('subscriptions.admin_billing_subscription_invoices.text_c3e815afba')}</span>
      </div>
      {invoicesStatus === 'pending' ? (
        <div
          className="p-4 space-y-3"
          role="status"
          aria-live="polite"
          aria-busy="true"
          data-testid="subscriptions-management-subscriptions-management-invoices-status-region"
        >
          <span className="sr-only">{t('subscriptions.AdminSubscriptionsError.loadingInvoices')}</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-6 gap-3 rounded-lg border border-border p-3 motion-safe:animate-pulse"
              aria-hidden="true"
            >
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 rounded bg-skeleton-base" />
            </div>
          ))}
        </div>
      ) : invoicesStatus === 'error' ? (
        <div className="p-8 text-center bg-danger-bg" role="alert">
          <p className="text-sm text-danger-text">{t('subscriptions.AdminSubscriptionsError.invoiceLoadFailed')}</p>
          <button
            type="button"
            onClick={() => void retryInvoices()}
            className="mt-3 min-h-11 min-w-11 rounded-lg border border-border bg-card px-4 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="subscriptions-management-subscriptions-management-invoices-retry-invoices"
          >
            {t('subscriptions.AdminSubscriptionsError.retry')}
          </button>
        </div>
      ) : invoices.length === 0 ? (
        <AdminSubscriptionsEmptyState
          title={t('subscriptions.admin_billing_subscription_invoices.text_5e193a73d8')}
          description={t('subscriptions.admin_billing_subscription_invoices.auto_e1af0c24ca')}
        />
      ) : (
        <>
          <div className="md:max-h-160 md:overflow-auto">
            <table data-admin-responsive-table className="w-full text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start">
              <thead className="sticky top-0 z-10 bg-floating border-b border-border">
                <tr>
                  {[
                    'subscriptions.admin_billing_subscription_invoices.invoice',
                    'subscriptions.admin_billing_subscription_invoices.date',
                    'subscriptions.admin_billing_subscription_invoices.plan',
                    'subscriptions.admin_billing_subscription_invoices.billing',
                    'subscriptions.admin_billing_subscription_invoices.amount',
                    'subscriptions.admin_billing_subscription_invoices.status',
                    '',
                  ].map((header, idx) => (
                    <th
                      key={header || 'actions'}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-secondary ${
                        idx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                      } ${idx === 6 ? 'text-end' : ''}`}
                    >
                      {header ? t(header) : <span className="sr-only">{t('subscriptions.admin_billing_subscription_invoices.actions')}</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((invoice, rowIndex) => {
                  const statusStyle = ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_STYLES[invoice.status];
                  const safeInvoicePdfUrl = isSafeAdminSubscriptionsInvoicePdfUrl(invoice.pdfUrl);

                  return (
                    <tr key={invoice.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                      <td className="max-md:static sticky start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border px-4 py-3 text-sm font-bold text-text-primary">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono">{displayValue(invoice.invoiceNo)}</span>
                          <CopyButton text={invoice.invoiceNo} label={invoice.invoiceNo} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-secondary">
                        {formatDate(invoice.date, locale)}
                      </td>
                      <td className="px-4 py-3 text-sm text-text-primary">
                        <Link
                          href={ADMIN_SUBSCRIPTIONS_ROUTES.plans}
                          className="inline-flex md:min-h-11 items-center text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                          title={t('subscriptions.admin_billing_subscription_invoices.manageSubscriptionPlans')}
                        >
                          {displayValue(invoice.planName)}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-secondary">{displayValue(invoice.billingCycle)}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-text-primary tabular-nums whitespace-nowrap">
                        {AdminSubscriptionsFormatCurrency(invoice.amount, invoice.currency, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-semibold ${statusStyle.backgroundClass} ${statusStyle.textClass}`}
                          data-testid={`subscriptions-management-subscriptions-management-invoices-status-badge-${invoice.id}`}
                        >
                          {renderInvoiceStatusIcon(invoice.status)}
                          {t(statusStyle.labelKey)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-start md:text-end">
                        <button
                          type="button"
                          onClick={() => { if (safeInvoicePdfUrl) window.open(invoice.pdfUrl, '_blank', 'noopener,noreferrer'); }}
                          disabled={!safeInvoicePdfUrl}
                          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg p-1.5 text-secondary motion-safe:transition-all motion-safe:duration-base hover:bg-input hover:text-primary-text motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label={safeInvoicePdfUrl ? t('admin_billing_subscription_invoices.auto_download', { invoice: invoice.invoiceNo }) : t('subscriptions.AdminAuditRepair.invoicePdfUnavailable')}
                          title={safeInvoicePdfUrl ? t('admin_billing_subscription_invoices.auto_download', { invoice: invoice.invoiceNo }) : t('subscriptions.AdminAuditRepair.invoicePdfUnavailable')}
                          data-testid={`admin_subscriptions-admin_subscriptions-invoices-click-map73-${rowIndex}-1`}
                        >
                          <Download size={18} aria-hidden="true" strokeWidth={2} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border px-4 py-3 bg-floating">
            <AdminNavigationLayoutPagination
              currentPage={currentInvoicePage}
              totalPages={invoiceTotalPages}
              totalItems={invoiceTotal}
              itemsPerPage={invoiceItemsPerPage}
              onPageChange={setCurrentInvoicePage}
            />
          </div>
        </>
      )}
    </div>
  );
}
