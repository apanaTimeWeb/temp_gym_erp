// RESPONSIBILITY: Displays page-level metrics with separate totals for each currency; no cross-currency sum is produced.
'use client';
import { AlertCircle, Coins } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { formatCurrency as SuperadminBillingInvoicesFormatCurrency, formatSuperadminInvoiceCount } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormatCurrency';
import type { SuperadminBillingInvoicesStatsBarProps } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/types/superadmin_billing_invoices_management_stats_bar.types';

const STAT_TONES = {
  success: {
    iconBox: 'bg-success-bg border border-border text-success-text',
  },
  warning: {
    iconBox: 'bg-warning-bg border border-border text-warning-text',
  },
  danger: {
    iconBox: 'bg-danger-bg border border-border text-danger-text',
  },
} as const;

export default function SuperadminBillingInvoicesManagementStatsBar({ totalsByCurrency, overdueCount }: SuperadminBillingInvoicesStatsBarProps) {
  const locale = useLocale();
  const t = useTranslations('superadmin_billing_invoices');
  const currencies = Object.keys(totalsByCurrency).sort();
  const renderCurrencyTotals = (key: 'totalRevenue' | 'failedRevenue' | 'pendingRevenue') => currencies.length
    ? currencies.map((currency) => `${currency}: ${SuperadminBillingInvoicesFormatCurrency((totalsByCurrency[currency]?.[key] ?? 0), currency, locale)}`).join(' · ')
    : '—';
  const cards = [
    { label: t('ui.page_total_collected'), value: renderCurrencyTotals('totalRevenue'), tone: 'success', Icon: Coins },
    { label: t('ui.page_failed_payments'), value: renderCurrencyTotals('failedRevenue'), tone: 'danger', Icon: AlertCircle },
    { label: t('ui.page_pending_revenue'), value: renderCurrencyTotals('pendingRevenue'), tone: 'warning', Icon: Coins },
    { label: t('ui.page_overdue_count'), value: formatSuperadminInvoiceCount(overdueCount, locale), tone: 'danger', Icon: AlertCircle },
  ] as const;

  return (
    <section aria-label={t('ui.current_page_summary')}>
      <p className="mb-2.5 text-xs text-text-secondary">{t('ui.current_page_summary_note')}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, tone, Icon }) => {
          const style = STAT_TONES[tone];
          return (
            <div
              key={label}
              className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-2.5">
                <div className={`rounded-xl p-2 shrink-0 ${style.iconBox}`}>
                  <Icon size={16} strokeWidth={2} aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold uppercase leading-tight tracking-wider text-text-secondary">{label}</p>
              </div>
              <p className="min-w-0 break-words text-lg sm:text-xl font-extrabold text-text-primary tabular-nums">{value}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
