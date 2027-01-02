'use client';
// RESPONSIBILITY: Renders Member Payments & Receipts table with skeleton, semantic status badges, and minor-unit amounts.
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { useMemberPaymentsQueries } from '@/app/frontend_member/member_payments/payments_history/hooks/useMemberPaymentsQueries';
import {
  getPaymentStatusBadgeClass,
  memberPaymentsFormatCurrency,
  memberPaymentsFormatDate,
} from '@/app/frontend_member/member_payments/payments_history/utils/member_payments_history.utils';

export default function MemberPaymentsHistoryMain() {
  const t = useTranslations('MEMBER_PAYMENTS_HISTORY');
  const locale = useLocale();
  const state = useMemberPaymentsQueries();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-text-primary">{t('TITLE')}</h1>

      {state.errorText && (
        <div
          role="alert"
          data-testid="member-payments-error"
          className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-danger-text"
        >
          <span>{state.errorText}</span>
          <button
            type="button"
            onClick={state.retryLoad}
            className="min-h-11 px-4 rounded-xl border border-danger text-xs font-semibold hover:bg-card motion-safe:transition-colors"
          >
            {t('ACTIONS.RETRY')}
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card shadow-card overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead className="bg-floating border-b border-border text-xs uppercase text-secondary">
            <tr>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.RECEIPT')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.DATE')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.METHOD')}</th>
              <th scope="col" className="px-4 py-3 text-end">{t('COLUMNS.AMOUNT')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.STATUS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {state.isLoading &&
              [1, 2, 3].map((slot) => (
                <tr key={slot}>
                  <td colSpan={5} className="px-4 py-3">
                    <div className="h-5 w-full rounded bg-surface-hover motion-safe:animate-pulse" />
                  </td>
                </tr>
              ))}
            {!state.isLoading &&
              state.items.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-xs text-text-primary">
                    {displayValue(p.receiptNumber)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {memberPaymentsFormatDate(p.paidAt, locale)}
                  </td>
                  <td className="px-4 py-3 text-text-primary">{displayValue(p.method)}</td>
                  <td className="px-4 py-3 text-end font-semibold tabular-nums text-text-primary">
                    {memberPaymentsFormatCurrency(p.amountMinor, p.currency, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPaymentStatusBadgeClass(p.status)}`}
                    >
                      {displayValue(p.status)}
                    </span>
                  </td>
                </tr>
              ))}
            {!state.isLoading && !state.errorText && state.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-secondary">
                  {t('EMPTY')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
