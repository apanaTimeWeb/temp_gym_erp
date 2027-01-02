'use client';
// RESPONSIBILITY: Main layout for Member Dashboard displaying KPIs and daily QR check-in button.
// DATA FLOW: useMemberDashboardQueries -> MemberDashboardOverviewMain -> semantic KPI cards.

import { useLocale, useTranslations } from 'next-intl';
import { CalendarCheck, CheckCircle2, CreditCard, Loader2, ShieldCheck } from 'lucide-react';

import { displayValue } from '@/lib/display_value';

import { useMemberDashboardQueries } from '@/app/frontend_member/member_dashboard/dashboard_overview/hooks/useMemberDashboardQueries';
import { memberDashboardFormatCurrency } from '@/app/frontend_member/member_dashboard/dashboard_overview/utils/member_dashboard_overview.utils';

export default function MemberDashboardOverviewMain() {
  const t = useTranslations('MEMBER_DASHBOARD_OVERVIEW');
  const locale = useLocale();
  const state = useMemberDashboardQueries();

  if (state.loadErrorText) {
    return (
      <div
        role="alert"
        data-testid="member-dashboard-error"
        className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-danger-text"
      >
        <span>{state.loadErrorText}</span>
        <button
          type="button"
          onClick={state.retryLoad}
          className="min-h-11 px-4 rounded-xl border border-danger text-xs font-semibold hover:bg-card motion-safe:transition-colors"
        >
          {t('ACTIONS.RETRY')}
        </button>
      </div>
    );
  }

  if (state.isLoading || !state.data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-14 w-64 rounded-xl bg-surface-hover motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="h-28 rounded-2xl border border-border bg-card motion-safe:animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const { member, activeSubscription, visitsThisMonth, totalPaidMinor, totalDueMinor } = state.data;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-text-primary">
            {t('WELCOME', { name: displayValue(member.fullName) })}
          </h1>
          <p className="text-sm text-secondary">
            {t('MEMBER_ID')}:{' '}
            <span className="font-semibold text-text-primary">
              {displayValue(member.memberCode)}
            </span>
            {member.branchName ? ` · ${member.branchName}` : ''}
          </p>
        </div>
        <button
          type="button"
          disabled={state.isCheckingIn}
          onClick={state.triggerCheckIn}
          data-testid="member-qr-checkin-btn"
          className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
        >
          {state.isCheckingIn ? (
            <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={18} aria-hidden="true" />
          )}
          {state.isCheckingIn ? t('CHECKING_IN') : t('QR_CHECKIN')}
        </button>
      </header>

      {state.feedback && (
        <div
          role={state.feedback.kind === 'error' ? 'alert' : 'status'}
          data-testid="member-checkin-feedback"
          className={
            state.feedback.kind === 'error'
              ? 'rounded-xl border border-danger bg-danger-bg px-4 py-2.5 text-sm text-danger-text'
              : 'rounded-xl border border-success bg-success-bg px-4 py-2.5 text-sm text-success-text'
          }
        >
          {state.feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase text-secondary">
              {t('KPI.ACTIVE_PLAN')}
            </span>
            <ShieldCheck size={18} className="text-primary-text" aria-hidden="true" />
          </div>
          <p className="text-lg font-bold text-text-primary">
            {activeSubscription ? activeSubscription.planName : t('KPI.NO_PLAN')}
          </p>
          <p className="text-xs text-secondary mt-1">
            {activeSubscription
              ? t('KPI.VALID_TILL', { date: activeSubscription.endDate })
              : t('KPI.NO_SUBSCRIPTION')}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase text-secondary">
              {t('KPI.VISITS_THIS_MONTH')}
            </span>
            <CalendarCheck size={18} className="text-success-text" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-text-primary">
            {displayValue(visitsThisMonth)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase text-secondary">
              {t('KPI.TOTAL_PAID')}
            </span>
            <CreditCard size={18} className="text-success-text" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-success-text">
            {memberDashboardFormatCurrency(totalPaidMinor, member.currency, locale)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card min-w-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase text-secondary">
              {t('KPI.OUTSTANDING_DUE')}
            </span>
            <CreditCard size={18} className="text-danger-text" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold tabular-nums text-danger-text">
            {memberDashboardFormatCurrency(totalDueMinor, member.currency, locale)}
          </p>
        </div>
      </div>
    </div>
  );
}
