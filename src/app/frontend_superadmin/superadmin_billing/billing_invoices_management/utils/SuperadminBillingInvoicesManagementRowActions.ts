/** Shared status styling and WhatsApp share helpers for desktop invoice rows and mobile cards. */
import {
  SUPERADMIN_BILLING_INVOICES_MANAGEMENT_EXTERNAL,
  SUPERADMIN_INVOICE_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { formatSuperadminInvoiceDate } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementDisplayUtils';
import { formatCurrency as SuperadminBillingInvoicesFormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormatCurrency';
import * as WhatsAppFormatter from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementWhatsappReceiptFormatter';

import type { SaaSInvoice } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management.types';

type TranslateFn = (key: string, values?: Record<string, string | number>) => string;

export const INVOICE_STATUS_BADGE_CLASSES: Record<SaaSInvoice['status'], string> = {
  PAID: 'text-success-text bg-success-bg',
  PENDING: 'text-warning-text bg-warning-bg',
  FAILED: 'text-danger-text bg-danger-bg',
  OVERDUE: 'text-danger-text bg-danger-bg',
};

/** Builds and opens a sanitized WhatsApp share intent for an invoice record. */
export function shareSuperadminInvoiceWhatsApp(inv: SaaSInvoice, locale: string, t: TranslateFn): void {
  const dateStr = formatSuperadminInvoiceDate(inv.issuedAt, locale);
  const waText = WhatsAppFormatter.formatReceipt({
    title: t('ui.whatsapp_invoice_title'),
    subtitle: t('ui.whatsapp_invoice_subtitle'),
    date: dateStr,
    dateLabel: t('ui.whatsapp_date_label'),
    customerInformationTitle: t('ui.whatsapp_customer_information'),
    customerInfo: {
      [t('ui.whatsapp_gym')]: inv.tenantName,
      [t('ui.whatsapp_invoice_id')]: inv.id,
    },
    sections: [
      {
        items: {
          [t('ui.whatsapp_plan')]: inv.planName,
          [t('ui.whatsapp_amount')]: SuperadminBillingInvoicesFormatCurrency(inv.amount, inv.currency, locale),
          [t('ui.whatsapp_status')]: t(`ui.status_${String(inv.status).toLowerCase()}`),
        },
      },
    ],
    footer: inv.status === SUPERADMIN_INVOICE_STATUS_CODES.PAID
      ? t('ui.whatsapp_thank_you')
      : t('ui.whatsapp_payment_reminder'),
  });
  window.open(SUPERADMIN_BILLING_INVOICES_MANAGEMENT_EXTERNAL.WHATSAPP_SHARE(waText), '_blank', 'noopener,noreferrer');
}
