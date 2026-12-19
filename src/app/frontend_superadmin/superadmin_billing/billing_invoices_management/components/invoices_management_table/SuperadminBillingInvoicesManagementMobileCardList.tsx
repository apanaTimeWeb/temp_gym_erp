// RESPONSIBILITY: Renders responsive <768px mobile card list for paginated invoices.
'use client';

import { Mail, MessageCircle, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';

import SuperadminBillingInvoicesEmptyState from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/components/invoices_management_empty_state/SuperadminBillingInvoicesManagementEmptyState';
import { SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/config/superadmin_billing_invoices_management.url_config';
import { useSuperadminBillingInvoicesManagementInvoiceActions } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementInvoiceActions';
import { displaySuperadminInvoiceValue, formatSuperadminInvoiceDate } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementDisplayUtils';
import { formatCurrency as SuperadminBillingInvoicesFormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormatCurrency';
import { INVOICE_STATUS_BADGE_CLASSES, shareSuperadminInvoiceWhatsApp } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementRowActions';

import type { SaaSInvoice } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';

interface MobileCardListProps {
  invoices: readonly SaaSInvoice[];
  onLogPaymentClick: () => void;
}

/** Mobile (<768px) card-stack view eliminating horizontal table overflow on narrow screens. */
export default function SuperadminBillingInvoicesManagementMobileCardList({
  invoices,
  onLogPaymentClick,
}: MobileCardListProps) {
  const t = useTranslations('superadmin_billing_invoices');
  const locale = useLocale();
  const { downloadInvoice, resendInvoice, isDownloading, isResending } = useSuperadminBillingInvoicesManagementInvoiceActions();

  if (invoices.length === 0) {
    return <SuperadminBillingInvoicesEmptyState onLogPaymentClick={onLogPaymentClick} />;
  }

  return (
    <div className="divide-y divide-border" data-testid="superadmin_billing_invoices-mobile-card-list">
      {invoices.map((inv) => (
        <article key={inv.id} className="p-4 space-y-3 bg-card">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-sm font-semibold text-text-primary break-all">{displaySuperadminInvoiceValue(inv.id)}</span>
              <CopyButton value={inv.id} label={t('ui.copy_invoice_id', { id: inv.id })} />
            </div>
            <span className={`px-2.5 py-1 rounded-md text-xs font-bold shrink-0 ${INVOICE_STATUS_BADGE_CLASSES[inv.status] || 'bg-surface-highlight text-text-secondary'}`}>
              {t(`ui.status_${String(inv.status || 'unknown').toLowerCase()}`)}
            </span>
          </div>

          <div className="min-w-0">
            <Link
              href={`${SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES.CROSS_LINK_GYMS_DETAIL}/${encodeURIComponent(inv.tenantId)}`}
              className="text-sm font-bold text-primary-text hover:underline hover:text-primary-hover break-words"
              title={t('ui.view_gym_details', { name: inv.tenantName })}
            >
              {displaySuperadminInvoiceValue(inv.tenantName)}
            </Link>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt className="text-text-secondary">{t('ui.amount_b2f40690')}</dt>
              <dd className="font-bold text-text-primary tabular-nums">{SuperadminBillingInvoicesFormatCurrency(inv.amount, inv.currency, locale)}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">{t('ui.plan_0b6cbdf7')}</dt>
              <dd className="text-text-primary">{displaySuperadminInvoiceValue(inv.planName)}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">{t('ui.type_a1fa2777')}</dt>
              <dd className="text-text-primary">{inv.invoiceType ? t(`ui.invoice_type_${String(inv.invoiceType).toLowerCase()}`) : '—'}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">{t('ui.date_44749712')}</dt>
              <dd className="text-text-primary">{inv.issuedAt ? formatSuperadminInvoiceDate(inv.issuedAt, locale) : '—'}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button type="button" title={t('ui.resend_to_email_737e04cb')} onClick={() => void resendInvoice(inv.id)} disabled={isResending} aria-busy={isResending} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-primary-text motion-safe:transition-colors p-2 bg-input hover:bg-surface-hover rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('ui.resend_invoice_aria', { id: inv.id })}>
              <Mail size={18} strokeWidth={2} />
            </button>
            <button type="button" title={t('ui.share_via_whatsapp_3c1a812c')} onClick={() => shareSuperadminInvoiceWhatsApp(inv, locale, t)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-success-text motion-safe:transition-colors p-2 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('ui.share_invoice_whatsapp_aria', { id: inv.id })}>
              <MessageCircle size={18} strokeWidth={2} />
            </button>
            <button type="button" onClick={() => void downloadInvoice(inv.id)} disabled={isDownloading} aria-busy={isDownloading} className="min-h-11 text-xs font-semibold text-text-primary hover:bg-surface-hover border border-border px-3 py-2 rounded-md inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors" aria-label={t('ui.download_invoice_pdf_aria', { id: inv.id })}>
              <Receipt size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('ui.download_pdf_26072986')}</span>
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
