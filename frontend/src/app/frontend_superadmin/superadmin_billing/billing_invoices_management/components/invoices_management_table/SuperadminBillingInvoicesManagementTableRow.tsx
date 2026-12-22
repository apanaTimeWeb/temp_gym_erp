// RESPONSIBILITY: Renders/orchestrates SuperadminBillingInvoicesTableRow within its owning Superadmin feature module; no direct backend implementation.
'use client';


import { MessageCircle, Mail, Receipt } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';

import CopyButton from '@/components/ui/CopyButton';
import { SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/config/superadmin_billing_invoices_management.url_config';
import { useSuperadminBillingInvoicesManagementInvoiceActions } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementInvoiceActions';
import { displaySuperadminInvoiceValue, formatSuperadminInvoiceDate } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementDisplayUtils';
import { formatCurrency as SuperadminBillingInvoicesFormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormatCurrency';
import { INVOICE_STATUS_BADGE_CLASSES, shareSuperadminInvoiceWhatsApp } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementRowActions';

import type { SuperadminBillingInvoicesTableRowProps } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management_table_row.types';
import type { MouseEvent } from 'react';

/** @description Renders a single invoice table row and its permitted row actions. @dependencies Receives a feature-owned invoice record and action callbacks. @edge-case Nullable paid-at and payment fields render safely without breaking row semantics. */
export default function SuperadminBillingInvoicesManagementTableRow({ invoice: inv }: SuperadminBillingInvoicesTableRowProps) {
  const t = useTranslations('superadmin_billing_invoices');
    const locale = useLocale();

    const { downloadInvoice, resendInvoice, isDownloading, isResending } = useSuperadminBillingInvoicesManagementInvoiceActions();
    const handleShareWhatsApp = (e: MouseEvent) => {
        e.stopPropagation();
        shareSuperadminInvoiceWhatsApp(inv, locale, t);
    };
    const handleDownload = async (e: MouseEvent) => {
        e.stopPropagation();
        await downloadInvoice(inv.id);
    };
    const handleResendEmail = async (e: MouseEvent) => {
        e.stopPropagation();
        await resendInvoice(inv.id);
    };
    return (<tr
      tabIndex={0}
      className="hover:bg-surface-hover focus-visible:bg-surface-hover motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
      data-testid={`superadmin_billing_invoices-table-row-${inv.id}`}
    >
      {/* 1. Frozen Sticky Invoice ID Column */}
      <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b border-e border-border px-4 py-3.5 motion-safe:transition-colors font-mono text-sm">
        <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-text-primary">
          <span>{displaySuperadminInvoiceValue(inv.id)}</span>
          <CopyButton value={inv.id} label={t('ui.copy_invoice_id', { id: inv.id })} />
        </div>
      </td>

      {/* 3. Gym Name */}
      <td className="p-4 text-sm font-bold text-text-primary border-b border-border">
        <Link
          href={`${SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES.CROSS_LINK_GYMS_DETAIL}/${encodeURIComponent(inv.tenantId)}`}
          onClick={(e) => e.stopPropagation()}
          className="truncate block max-w-48 text-primary-text hover:text-primary-hover hover:underline motion-safe:transition-colors"
          title={t('ui.view_gym_details', { name: inv.tenantName })}
        >
          {displaySuperadminInvoiceValue(inv.tenantName)}
        </Link>
      </td>

      {/* 4. Tax ID */}
      <td className="p-4 text-sm text-text-secondary font-mono border-b border-border">
        <div className="flex items-center gap-1">
          <span>{displaySuperadminInvoiceValue(inv.taxId)}</span>
          {inv.taxId ? <CopyButton value={inv.taxId} label={t('ui.copy_tax_id', { id: inv.taxId })} /> : null}
        </div>
      </td>

      {/* 5. Plan */}
      <td className="p-4 text-sm text-text-secondary border-b border-border">
        {inv.planName ? (
          <Link
            href={`${SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES.CROSS_LINK_BILLING_PLANS}?search=${encodeURIComponent(inv.planName)}`}
            onClick={(e) => e.stopPropagation()}
            className="text-text-secondary hover:text-primary-text hover:underline motion-safe:transition-colors"
            title={t('ui.view_plan', { name: inv.planName })}
          >
            {displaySuperadminInvoiceValue(inv.planName)}
          </Link>
        ) : (
          '—'
        )}
      </td>

      {/* 6. Invoice Type */}
      <td className="p-4 text-sm text-text-secondary capitalize border-b border-border">{inv.invoiceType ? t(`ui.invoice_type_${String(inv.invoiceType).toLowerCase()}`) : '—'}</td>

      {/* 7. Amount */}
      <td className="p-4 text-sm font-bold text-text-primary border-b border-border tabular-nums">{SuperadminBillingInvoicesFormatCurrency(inv.amount, inv.currency, locale)}</td>

      {/* 8. Status */}
      <td className="p-4 border-b border-border">
        <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${INVOICE_STATUS_BADGE_CLASSES[inv.status] || 'bg-surface-highlight text-text-secondary'}`}>
          {t(`ui.status_${String(inv.status || 'unknown').toLowerCase()}`)}
        </span>
      </td>

      {/* 9. Issued Date */}
      <td className="p-4 text-sm text-text-secondary border-b border-border">{inv.issuedAt ? formatSuperadminInvoiceDate(inv.issuedAt, locale) : '—'}</td>

      {/* 10. Actions (Rule 64 Desktop Hover Reveal) */}
      <td className="p-4 text-end border-b border-border whitespace-nowrap">
        <div className="flex items-center justify-end gap-1.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity">
          <button type="button" title={t('ui.resend_to_email_737e04cb')} onClick={handleResendEmail} disabled={isResending} aria-busy={isResending} className="text-text-secondary hover:text-primary-text motion-safe:transition-colors p-1.5 bg-input hover:bg-surface-hover rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 flex items-center justify-center cursor-pointer" aria-label={t('ui.resend_invoice_aria', { id: inv.id })} data-testid="superadmin_billing_invoices-superadmin-invoices-table-row-row-resend-to-email">
            <Mail size={18} strokeWidth={2}/>
          </button>
          <button type="button" title={t('ui.share_via_whatsapp_3c1a812c')} onClick={handleShareWhatsApp} className="text-text-secondary hover:text-success-text motion-safe:transition-colors p-1.5 bg-input hover:bg-success-bg rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 min-w-11 flex items-center justify-center cursor-pointer" aria-label={t('ui.share_invoice_whatsapp_aria', { id: inv.id })} data-testid="superadmin_billing_invoices-superadmin-invoices-table-row-share-via-whats-app">
            <MessageCircle size={18} strokeWidth={2}/>
          </button>
          <button type="button" onClick={handleDownload} disabled={isDownloading} aria-busy={isDownloading} className="text-xs font-semibold text-text-primary hover:bg-surface-hover border border-border px-2.5 py-1.5 rounded-md flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11 cursor-pointer motion-safe:transition-colors" aria-label={t('ui.download_invoice_pdf_aria', { id: inv.id })} data-testid="superadmin_billing_invoices-superadmin-invoices-table-row-table-row-download-pdf">
            <Receipt size={18} strokeWidth={2}/> <span>{t('ui.download_pdf_26072986')}</span>
          </button>
        </div>
      </td>
    </tr>);
}

