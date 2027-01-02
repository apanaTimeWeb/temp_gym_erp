'use client';
// RESPONSIBILITY: Renders Member Attendance history table with skeleton, empty, safe error, and race-safe QR check-in button.
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle2, Loader2 } from 'lucide-react';

import { displayValue } from '@/lib/display_value';

import { useMemberAttendanceQueries } from '@/app/frontend_member/member_attendance/attendance_history/hooks/useMemberAttendanceQueries';
import { formatAttendanceTime } from '@/app/frontend_member/member_attendance/attendance_history/utils/member_attendance_history.utils';

export default function MemberAttendanceHistoryMain() {
  const t = useTranslations('MEMBER_ATTENDANCE_HISTORY');
  const locale = useLocale();
  const state = useMemberAttendanceQueries();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-text-primary">{t('TITLE')}</h1>
        <button
          type="button"
          disabled={state.isCheckingIn}
          onClick={state.triggerCheckIn}
          data-testid="member-attendance-checkin-btn"
          className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50"
        >
          {state.isCheckingIn ? (
            <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} aria-hidden="true" />
          )}
          {state.isCheckingIn ? t('CHECKING_IN') : t('CHECKIN_NOW')}
        </button>
      </div>

      {state.feedback && (
        <div
          role={state.feedback.kind === 'error' ? 'alert' : 'status'}
          data-testid="member-attendance-feedback"
          className={
            state.feedback.kind === 'error'
              ? 'rounded-xl border border-danger bg-danger-bg px-4 py-2 text-sm text-danger-text'
              : 'rounded-xl border border-success bg-success-bg px-4 py-2 text-sm text-success-text'
          }
        >
          {state.feedback.text}
        </div>
      )}

      {state.errorText && (
        <div
          role="alert"
          data-testid="member-attendance-error"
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
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.DATE')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.CHECK_IN')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.METHOD')}</th>
              <th scope="col" className="px-4 py-3 text-start">{t('COLUMNS.STATUS')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {state.isLoading &&
              [1, 2, 3].map((slot) => (
                <tr key={slot}>
                  <td colSpan={4} className="px-4 py-3">
                    <div className="h-5 w-full rounded bg-surface-hover motion-safe:animate-pulse" />
                  </td>
                </tr>
              ))}
            {!state.isLoading &&
              state.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 tabular-nums text-text-primary">{displayValue(item.date)}</td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {formatAttendanceTime(item.checkInAt, locale)}
                  </td>
                  <td className="px-4 py-3 text-text-primary">{displayValue(item.method)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success-text">
                      {displayValue(item.status)}
                    </span>
                  </td>
                </tr>
              ))}
            {!state.isLoading && !state.errorText && state.items.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-secondary">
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
