'use client';
// RESPONSIBILITY: Renders assigned workout plans, diet plans, PT assignments, and coaching sessions.
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { useMemberBookingsQueries } from '@/app/frontend_member/member_bookings/bookings_overview/hooks/useMemberBookingsQueries';

function formatSessionTime(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default function MemberBookingsOverviewMain() {
  const t = useTranslations('MEMBER_BOOKINGS_OVERVIEW');
  const locale = useLocale();
  const state = useMemberBookingsQueries();

  if (state.errorText) {
    return (
      <div
        role="alert"
        data-testid="member-bookings-error"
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
    );
  }

  if (state.isLoading || !state.data) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-8 w-64 rounded-lg bg-surface-hover motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-36 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
          <div className="h-36 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        </div>
        <div className="h-32 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
      </div>
    );
  }

  const { workoutPlans, dietPlans, ptAssignments, sessions } = state.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-text-primary">{t('TITLE')}</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-bold text-text-primary">{t('SECTIONS.WORKOUT_PLANS')}</h2>
          {workoutPlans.length === 0 ? (
            <p className="text-sm text-secondary">{t('EMPTY.WORKOUT_PLANS')}</p>
          ) : (
            workoutPlans.map((w) => (
              <div key={w.id} className="rounded-xl bg-surface-hover border border-border p-3 text-sm">
                <p className="font-semibold text-text-primary">{displayValue(w.title)}</p>
                <p className="text-xs text-secondary">
                  {w.goal || t('FALLBACK.GENERAL_FITNESS')} · {w.level || t('FALLBACK.ALL_LEVELS')} ·{' '}
                  {t('SINCE', { date: w.start_date })}
                </p>
              </div>
            ))
          )}
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h2 className="text-base font-bold text-text-primary">{t('SECTIONS.DIET_PLANS')}</h2>
          {dietPlans.length === 0 ? (
            <p className="text-sm text-secondary">{t('EMPTY.DIET_PLANS')}</p>
          ) : (
            dietPlans.map((d) => (
              <div key={d.id} className="rounded-xl bg-surface-hover border border-border p-3 text-sm">
                <p className="font-semibold text-text-primary">{displayValue(d.title)}</p>
                <p className="text-xs text-secondary">
                  {d.goal || t('FALLBACK.BALANCED')} ·{' '}
                  {d.calories_target != null
                    ? t('KCAL', { value: d.calories_target })
                    : t('FALLBACK.CUSTOM')}{' '}
                  · {t('SINCE', { date: d.start_date })}
                </p>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <h2 className="text-base font-bold text-text-primary">{t('SECTIONS.PT_AND_SESSIONS')}</h2>
        {ptAssignments.length === 0 && sessions.length === 0 ? (
          <p className="text-sm text-secondary">{t('EMPTY.PT_AND_SESSIONS')}</p>
        ) : (
          <div className="space-y-2">
            {ptAssignments.map((p) => (
              <div
                key={p.id}
                className="rounded-xl bg-surface-hover border border-border p-3 flex flex-wrap justify-between gap-2 text-sm"
              >
                <span className="font-semibold text-text-primary">
                  {t('TRAINER', { name: displayValue(p.trainerName) })}
                </span>
                <span className="tabular-nums text-secondary">
                  {t('SESSIONS_PROGRESS', {
                    completed: p.completedSessions,
                    total: p.totalSessions,
                    remaining: p.remainingSessions,
                  })}
                </span>
              </div>
            ))}
            {sessions.map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-surface-hover border border-border p-3 flex flex-wrap justify-between gap-2 text-sm"
              >
                <span className="font-semibold text-text-primary">
                  {t('TRAINER', { name: displayValue(s.trainerName) })}
                </span>
                <span className="tabular-nums text-secondary">
                  {formatSessionTime(s.scheduledAt, locale)} ·{' '}
                  {t('SESSION_MINUTES', { minutes: s.durationMinutes })} · {displayValue(s.status)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
