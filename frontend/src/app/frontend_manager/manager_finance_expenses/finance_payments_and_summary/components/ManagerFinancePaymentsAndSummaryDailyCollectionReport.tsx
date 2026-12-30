// RESPONSIBILITY: Renders the Daily Collection Report / Cashier Day-End Tally for the Manager Finance module.
'use client';
import { DollarSign, Smartphone, CreditCard, Banknote, FileSpreadsheet, Printer } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';
import { ManagerFinancePaymentsAndSummaryFormatCurrency, ManagerFinancePaymentsAndSummaryFormatDate } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryFormatters';
import CopyButton from '@/components/ui/CopyButton';
import { FINANCE_STATUS_STYLES } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/constants/manager_finance_payments_and_summary_shared.constants';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatInvoiceDisplay(invoiceNumber: string): string {
  return UUID_PATTERN.test(invoiceNumber) ? `#${invoiceNumber.slice(-6)}` : invoiceNumber;
}

const COLLECTION_HEADER_KEYS = [
  'TABLE_HEADER_INVOICE_NO',
  'TABLE_HEADER_MEMBER',
  'TEXT_METHOD',
  'TABLE_HEADER_AMOUNT',
  'TABLE_HEADER_STATUS',
  'TABLE_HEADER_DATE',
] as const;

export default function ManagerFinancePaymentsAndSummaryDailyCollectionReport() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const locale = useLocale();
  const formatCurrency = (val: number) => ManagerFinancePaymentsAndSummaryFormatCurrency(val, ManagerEnvConfig.currencyCode, locale);
  const { payments } = useManagerFinancePaymentsAndSummaryLogic();

  const upiTotal = payments.filter((p) => p.method === 'UPI').reduce((sum, p) => sum + p.amount, 0);
  const cashTotal = payments.filter((p) => p.method === 'Cash').reduce((sum, p) => sum + p.amount, 0);
  const cardTotal = payments.filter((p) => p.method === 'Card').reduce((sum, p) => sum + p.amount, 0);
  const netbankingTotal = payments.filter((p) => p.method === 'NetBanking' || p.method === 'Cheque').reduce((sum, p) => sum + p.amount, 0);
  const dayTotal = payments.reduce((sum, p) => sum + p.amount, 0);

  const tableHeaders = COLLECTION_HEADER_KEYS.map((key) => t(key));

  return (
    <div className="relative bg-card border border-border rounded-2xl shadow-card overflow-hidden" data-testid="manager_finance-daily-collection-report">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-success" />
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-floating">
        <div>
          <h2 className="text-base font-bold text-text-primary">{t('COPY_DAILY_COLLECTION_TITLE')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_DAILY_COLLECTION_SUBTITLE')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-11 min-w-11 flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-input text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_PRINT_DAY_END_TALLY')}
          </button>
        </div>
      </div>

      {/* KPI Breakdown Cards */}
      <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 border-b border-border bg-card">
        <div className="p-4 rounded-xl bg-page border border-border">
          <div className="flex items-center gap-2 text-primary-text text-xs font-bold uppercase tracking-wider mb-1">
            <DollarSign size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_TOTAL_DAY_COLLECTION')}
          </div>
          <p className="text-xl font-extrabold tabular-nums text-text-primary">{formatCurrency(dayTotal)}</p>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_TRANSACTIONS_COUNT', { count: payments.length })}</p>
        </div>

        <div className="p-4 rounded-xl bg-page border border-border">
          <div className="flex items-center gap-2 text-success-text text-xs font-bold uppercase tracking-wider mb-1">
            <Banknote size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_CASH_IN_DRAWER')}
          </div>
          <p className="text-xl font-extrabold tabular-nums text-success-text">{formatCurrency(cashTotal)}</p>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_PHYSICAL_CASHIER_TALLY')}</p>
        </div>

        <div className="p-4 rounded-xl bg-page border border-border">
          <div className="flex items-center gap-2 text-info-text text-xs font-bold uppercase tracking-wider mb-1">
            <Smartphone size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_UPI_QR_DYNAMIC')}
          </div>
          <p className="text-xl font-extrabold tabular-nums text-info-text">{formatCurrency(upiTotal)}</p>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_DIRECT_BANK_TRANSFER')}</p>
        </div>

        <div className="p-4 rounded-xl bg-page border border-border">
          <div className="flex items-center gap-2 text-warning-text text-xs font-bold uppercase tracking-wider mb-1">
            <CreditCard size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_CARD_POS_TERMINAL')}
          </div>
          <p className="text-xl font-extrabold tabular-nums text-warning-text">{formatCurrency(cardTotal)}</p>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_EDC_MACHINE_SWIPE')}</p>
        </div>

        <div className="p-4 rounded-xl bg-page border border-border">
          <div className="flex items-center gap-2 text-text-secondary text-xs font-bold uppercase tracking-wider mb-1">
            <FileSpreadsheet size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_NETBANKING_CHEQUE')}
          </div>
          <p className="text-xl font-extrabold tabular-nums text-text-primary">{formatCurrency(netbankingTotal)}</p>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_NEFT_RTGS_SETTLEMENT')}</p>
        </div>
      </div>

      {/* Transaction List */}
      <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_DAILY_COLLECTION_TITLE')} tabIndex={0}>
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={tableHeaders}>
          <table className="w-full text-start text-sm">
            <thead className="sticky top-0 z-10 bg-floating border-b border-border">
              <tr>
                {tableHeaders.map((headerLabel, hIdx) => (
                  <th
                    key={COLLECTION_HEADER_KEYS[hIdx]}
                    className={`px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                      hIdx === 0 ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''
                    }`}
                  >
                    {headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={COLLECTION_HEADER_KEYS.length} className="px-5 py-8 text-center text-sm text-text-secondary">
                    {t('COPY_NO_PAYMENTS_FOUND_1')}
                  </td>
                </tr>
              ) : payments.slice(0, 5).map((p) => {
                const statusStyle = FINANCE_STATUS_STYLES[p.status] ?? { bg: 'bg-input', text: 'text-text-secondary' };
                return (
                <tr key={p.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="px-5 py-3.5 text-sm font-mono font-bold text-text-primary whitespace-nowrap sticky start-0 z-10 bg-card border-e border-border">
                    <div className="flex items-center gap-1.5">
                      <span title={p.invoiceNumber}>{formatInvoiceDisplay(p.invoiceNumber)}</span>
                      <CopyButton value={p.invoiceNumber} label={t('COPY_COPY_INVOICE_NUMBER')} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-sm text-text-primary whitespace-nowrap">{p.member?.name || t('COPY_MEMBER_FALLBACK', { id: p.memberId })}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-input text-text-primary border border-border">
                      {p.method}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm font-semibold tabular-nums text-success-text whitespace-nowrap">{formatCurrency(p.amount)}</td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-text-secondary whitespace-nowrap">{ManagerFinancePaymentsAndSummaryFormatDate(p.paidAt, locale)}</td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}
