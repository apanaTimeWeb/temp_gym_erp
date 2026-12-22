// RESPONSIBILITY: Renders the Defaulters List / Overdue Dues Register for Manager Finance from live API summary data.
'use client';
import Link from 'next/link';
import { AlertTriangle, MessageCircle, Banknote } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { ManagerInfrastructureFromManagerMinorUnits } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureFromManagerMinorUnits';
import CopyButton from '@/components/ui/CopyButton';
import { useManagerFinancePaymentsAndSummaryLogic } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/hooks/useManagerFinancePaymentsAndSummaryLogic';
import { useManagerFinancePaymentsAndSummaryUiStore } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/state/useManagerFinancePaymentsAndSummaryUiStore';
import type { FinanceDefaulterRecord } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/types/manager_finance_payments_and_summary.types';
import { ManagerFinancePaymentsAndSummaryFormatCurrency, ManagerFinancePaymentsAndSummaryFormatDate, ManagerFinancePaymentsAndSummaryMaskSensitiveData } from '@/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/utils/ManagerFinancePaymentsAndSummaryFormatters';

const TABLE_COLUMN_COUNT = 6;
const DEFAULTER_HEADER_KEYS = [
  'TABLE_HEADER_DEFAULTER_MEMBER',
  'TABLE_HEADER_DEFAULTER_PLAN',
  'TABLE_HEADER_OVERDUE_AMOUNT',
  'TABLE_HEADER_DUE_DATE',
  'TABLE_HEADER_DAYS_OVERDUE',
  'TABLE_HEADER_ACTIONS',
] as const;

export default function ManagerFinancePaymentsAndSummaryDefaultersList() {
  const t = useTranslations('MANAGER_FINANCE_PAYMENTS_AND_SUMMARY');
  const locale = useLocale();
  const formatCurrency = (val: number) => ManagerFinancePaymentsAndSummaryFormatCurrency(val, ManagerEnvConfig.currencyCode, locale);
  const { summary, summaryPending, summaryError, reload } = useManagerFinancePaymentsAndSummaryLogic();
  const setShowModal = useManagerFinancePaymentsAndSummaryUiStore((s) => s.setShowModal);
  const setPaymentPrefill = useManagerFinancePaymentsAndSummaryUiStore((s) => s.setPaymentPrefill);

  const defaulters: FinanceDefaulterRecord[] = summary?.defaulters ?? [];
  const totalOverdue = defaulters.reduce((sum, d) => sum + d.dueAmount, 0);
  const tableHeaders = DEFAULTER_HEADER_KEYS.map((key) => t(key));

  const sendWhatsAppReminder = (def: FinanceDefaulterRecord) => {
    const digits = def.memberPhone.replace(/\D/g, '');
    if (digits.length < 10) return;
    const targetPhone = digits.length === 10 ? `91${digits}` : digits;
    const text = encodeURIComponent(
      t('COPY_WHATSAPP_REMINDER_MESSAGE', {
        name: def.memberName,
        amount: formatCurrency(def.dueAmount),
        plan: def.planName,
      })
    );
    const popup = window.open(`https://wa.me/${targetPhone}?text=${text}`, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
  };

  return (
    <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden" data-testid="manager_finance-defaulters-list">
      <div className="px-6 py-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-overlay">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-danger-text shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold text-text-primary">{t('COPY_DEFAULTERS_TITLE')}</h2>
          </div>
          <p className="text-xs text-text-secondary mt-0.5">{t('COPY_DEFAULTERS_SUBTITLE')}</p>
        </div>
        <div className="text-end">
          <p className="text-xs text-text-secondary font-medium">{t('COPY_TOTAL_OVERDUE_DUES')}</p>
          <p className="text-lg font-bold tabular-nums text-danger-text">{formatCurrency(totalOverdue)}</p>
        </div>
      </div>

      <div className="max-h-160 overflow-auto" role="region" aria-label={t('COPY_DEFAULTERS_TITLE')} tabIndex={0}>
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={tableHeaders}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
              <tr>
                {tableHeaders.map((headerLabel, idx) => (
                  <th
                    key={DEFAULTER_HEADER_KEYS[idx]}
                    className={`px-5 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {summaryPending && !summary ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="px-5 py-8 text-center text-sm text-text-secondary" role="status" aria-busy="true">
                    {t('COPY_LOADING')}
                  </td>
                </tr>
              ) : summaryError && !summary ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="px-5 py-8 text-center space-y-3" role="alert">
                    <p className="text-sm font-medium text-danger-text">{summaryError}</p>
                    <button
                      type="button"
                      onClick={reload}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                    >
                      {t('COPY_TRY_AGAIN_1')}
                    </button>
                  </td>
                </tr>
              ) : defaulters.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="px-5 py-8 text-center text-sm text-text-secondary">
                    {t('COPY_NO_DEFAULTERS_FOUND')}
                  </td>
                </tr>
              ) : (
                defaulters.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                    <td className="sticky start-0 z-10 bg-card border-e border-border px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div>
                          <Link href={`/frontend_manager/manager_members/members_directory?search=${encodeURIComponent(d.memberName)}`} className="text-sm font-semibold text-text-primary hover:text-primary-text hover:underline">
                            {d.memberName}
                          </Link>
                          <p className="text-xs font-mono text-text-secondary">{ManagerFinancePaymentsAndSummaryMaskSensitiveData(d.memberPhone, 'phone')}</p>
                        </div>
                        <CopyButton value={d.memberPhone} label={t('COPY_COPY_PHONE_NUMBER')} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-text-primary whitespace-nowrap">{d.planName}</td>
                    <td className="px-5 py-3.5 text-sm font-bold tabular-nums text-danger-text whitespace-nowrap">{formatCurrency(d.dueAmount)}</td>
                    <td className="px-5 py-3.5 text-xs text-text-secondary whitespace-nowrap">{ManagerFinancePaymentsAndSummaryFormatDate(d.dueDate, locale)}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        d.daysOverdue > 30 ? 'bg-danger text-on-danger' : 'bg-warning-bg text-warning-text'
                      }`}>
                        {t('COPY_DAYS_OVERDUE', { count: d.daysOverdue })}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => sendWhatsAppReminder(d)}
                          title={t('COPY_SEND_WHATSAPP_REMINDER')}
                          aria-label={`${t('COPY_SEND_WHATSAPP_REMINDER')} - ${d.memberName}`}
                          className="min-h-11 min-w-11 p-2 flex items-center justify-center rounded-lg bg-success text-on-success hover:opacity-90 motion-safe:active:scale-95 motion-safe:transition-[opacity,transform] motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                        >
                          <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentPrefill({
                              memberId: d.memberId,
                              amount: ManagerInfrastructureFromManagerMinorUnits(d.dueAmount),
                              paymentType: 'DUE_SETTLEMENT',
                              notes: t('COPY_OVERDUE_SETTLEMENT_NOTES', { name: d.memberName, plan: d.planName }),
                            });
                            setShowModal(true);
                          }}
                          title={t('COPY_COLLECT_DUE_PAYMENT')}
                          aria-label={`${t('COPY_COLLECT_DUE_PAYMENT')} - ${d.memberName}`}
                          className="min-h-11 min-w-11 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-[background-color,transform] motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
                        >
                          <Banknote size={18} strokeWidth={2} aria-hidden="true" />
                          {t('COPY_COLLECT_DUE')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}
