'use client';
// RESPONSIBILITY: Renders authenticated member subscription history table with skeleton, error, empty, and minor-unit amounts.
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { useMemberMembershipQueries } from '@/app/frontend_member/member_membership/membership_overview/hooks/useMemberMembershipQueries';
import { memberMembershipFormatCurrency } from '@/app/frontend_member/member_membership/membership_overview/utils/member_membership_overview.utils';

export default function MemberMembershipOverviewMain() {
  const t = useTranslations('MEMBER_MEMBERSHIP_OVERVIEW');
  const locale = useLocale();
  const state = useMemberMembershipQueries();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-text-primary">{t('TITLE')}</h1>

      {state.errorText && (
        <div
          role="alert"
          data-testid="member-membership-error"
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
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.PLAN')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.START')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.END')}</th>
              <th scope="col" className="px-4 py-3 text-end">{t('COLUMNS.TOTAL')}</th>
              <th scope="col" className="px-4 py-3 text-end">{t('COLUMNS.PAID')}</th>
              <th scope="col" className="px-4 py-3 text-end">{t('COLUMNS.DUE')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.STATUS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {state.isLoading &&
              [1, 2, 3].map((slot) => (
                <tr key={slot}>
                  <td colSpan={7} className="px-4 py-3">
                    <div className="h-5 w-full rounded bg-surface-hover motion-safe:animate-pulse" />
                  </td>
                </tr>
              ))}
            {!state.isLoading &&
              state.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-text-primary">
                    {displayValue(item.planName)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {displayValue(item.startDate)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {displayValue(item.endDate)}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums text-text-primary">
                    {memberMembershipFormatCurrency(item.totalMinor, item.currency, locale)}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums text-success-text">
                    {memberMembershipFormatCurrency(item.paidMinor, item.currency, locale)}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums text-danger-text">
                    {memberMembershipFormatCurrency(item.dueMinor, item.currency, locale)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text">
                      {displayValue(item.status)}
                    </span>
                  </td>
                </tr>
              ))}
            {!state.isLoading && !state.errorText && state.items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-secondary">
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
