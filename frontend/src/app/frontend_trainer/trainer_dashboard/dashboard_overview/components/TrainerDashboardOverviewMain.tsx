"use client";
// RESPONSIBILITY: Dashboard view composition only. Each child owns its own server-state query via the canonical dashboard query key.
import { useLocale, useTranslations } from 'next-intl';
import { Award, Clock, RefreshCw, Target, Users } from 'lucide-react';
import { displayValue } from '@/lib/display_value';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import { TrainerDashboardFormatNumber } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewFormatNumber';
import { getTrainerDashboardUserSafeError } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewUserSafeError';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewTrainerInfrastructureSkeletonBlock';
import TrainerDashboardOverviewSectionErrorBoundary from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewSectionErrorBoundary';
import TrainerDashboardDateFilterDropdown from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewDateFilterDropdown';
import TrainerDashboardGoalTrendChart from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewGoalTrendChart';
import TrainerDashboardKPIs from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewKPIs';
import TrainerDashboardMembershipDistribution from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewMembershipDistribution';
import TrainerDashboardQuickActions from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewQuickActions';
import TrainerDashboardRecentProgress from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewRecentProgress';
import TrainerDashboardUpcomingSessions from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewUpcomingSessions';

export default function TrainerDashboardMain() {
  const locale = useLocale();
  const t = useTranslations('TRAINER_DASHBOARD');
  const dashboardQuery = useTrainerDashboardQuery();

  if (dashboardQuery.isInvalidRange) {
    return (
      <main className="min-h-full bg-page p-4 sm:p-6" aria-label={t('TEXT_DASHBOARD')}>
        <div className="mb-4"><TrainerDashboardDateFilterDropdown /></div>
        <p role="status" className="max-w-xl rounded-xl border border-danger bg-danger-bg p-4 text-danger-text">
          {t('TEXT_INVALID_DATE_RANGE')}
        </p>
      </main>
    );
  }

  if (dashboardQuery.isPending) {
    return (
      <main className="min-h-full bg-page p-4 sm:p-6" aria-busy="true" aria-label={t('TEXT_LOADING_DASHBOARD')}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => (
            <TrainerInfrastructureSkeletonBlock key={slot} className="h-28 rounded-xl border border-border" />
          ))}
        </div>
        <TrainerInfrastructureSkeletonBlock className="mt-5 h-72 rounded-xl border border-border" />
      </main>
    );
  }

  if (dashboardQuery.isError) {
    const safeDetail = getTrainerDashboardUserSafeError(dashboardQuery.error, {
      network: t('TEXT_DASHBOARD_ERROR_NETWORK'),
      timeout: t('TEXT_DASHBOARD_ERROR_TIMEOUT'),
      unexpected: t('TEXT_DASHBOARD_ERROR_UNEXPECTED'),
    });
    return (
      <main className="min-h-full bg-page p-4 sm:p-6">
        <div role="alert" className="max-w-xl rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
          <p className="font-semibold">{t('TEXT_UNABLE_TO_LOAD_DASHBOARD')}</p>
          <p className="mt-1 text-sm text-text-secondary">{safeDetail}</p>
          <button
            type="button"
            onClick={() => void dashboardQuery.refetch()}
            className="mt-3 h-11 min-h-11 inline-flex items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          >
            {t('TEXT_RETRY')}
          </button>
        </div>
      </main>
    );
  }

  const stats = dashboardQuery.data;
  const shiftWindow =
    stats?.trainerProfile?.shiftStart && stats?.trainerProfile?.shiftEnd
      ? `${stats.trainerProfile.shiftStart} – ${stats.trainerProfile.shiftEnd}`
      : null;

  return (
    <main className="min-h-full pb-10 bg-page text-text-primary">
      <div className="p-4 sm:p-6 space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-primary-subtle px-3 py-1 text-xs font-semibold text-primary-text">
                <span className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" aria-hidden="true" />
                <span>{t('TEXT_TRAINER_HUB_BADGE')}</span>
              </span>
              <h1 className="text-page-title font-extrabold text-text-primary">{t('TEXT_DASHBOARD')}</h1>
              <p className="text-sm text-text-secondary">{t('TEXT_TRAINER_OPERATIONAL_OVERVIEW')}</p>
            </div>
            <div className="w-full lg:w-auto shrink-0 flex flex-wrap items-center gap-2.5">
              <TrainerDashboardDateFilterDropdown />
              <button
                type="button"
                onClick={() => void dashboardQuery.refetch()}
                disabled={dashboardQuery.isFetching}
                aria-label={t('TEXT_REFRESH_DASHBOARD')}
                title={t('TEXT_REFRESH_DASHBOARD')}
                data-testid="trainer_dashboard-refresh-button"
                className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg px-3.5 py-2 text-xs sm:text-sm font-semibold text-info-text hover:bg-surface-hover disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
              >
                <RefreshCw size={18} strokeWidth={2} className={dashboardQuery.isFetching ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
                <span>{t('TEXT_REFRESH')}</span>
              </button>
            </div>
          </div>

          {stats && (
            <div className="relative pt-4 border-t border-border flex flex-wrap items-center gap-2.5 text-xs" data-testid="trainer_dashboard-quota-bar">
              {stats.trainerProfile?.name && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-primary-subtle px-3 py-1.5 font-semibold text-primary-text">
                  <Award size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                  <span>{t('TEXT_COACH_LABEL')}: <strong className="text-text-primary font-bold">{displayValue(stats.trainerProfile.name)}</strong></span>
                </div>
              )}
              {shiftWindow && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-warning-bg px-3 py-1.5 font-semibold text-warning-text">
                  <Clock size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
                  <span>{t('TEXT_SHIFT_LABEL')}: <strong className="text-text-primary font-bold">{shiftWindow}</strong></span>
                </div>
              )}
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-info-bg px-3 py-1.5 font-semibold text-info-text">
                <Users size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
                <span>{t('TEXT_ACTIVE_ROSTER_LABEL')}: <strong className="text-text-primary font-bold tabular-nums">{TrainerDashboardFormatNumber(stats.myMembersCount, locale)}</strong></span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-success-bg px-3 py-1.5 font-semibold text-success-text">
                <Target size={18} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
                <span>{t('TEXT_GOAL_RATE_LABEL')}: <strong className="text-success-text font-bold tabular-nums">{TrainerDashboardFormatNumber(stats.memberGoalCompletionRate, locale)}%</strong></span>
              </div>
            </div>
          )}
        </section>

        <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_DASHBOARD')}>
          <TrainerDashboardKPIs />
        </TrainerDashboardOverviewSectionErrorBoundary>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          <div className="md:col-span-2 xl:col-span-2 min-w-0">
            <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_GOAL_COMPLETION')}>
              <TrainerDashboardGoalTrendChart />
            </TrainerDashboardOverviewSectionErrorBoundary>
          </div>
          <div className="min-w-0">
            <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_MEMBERSHIP_DISTRIBUTION')}>
              <TrainerDashboardMembershipDistribution />
            </TrainerDashboardOverviewSectionErrorBoundary>
          </div>
          <div className="min-w-0">
            <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_QUICK_ACTIONS')}>
              <TrainerDashboardQuickActions />
            </TrainerDashboardOverviewSectionErrorBoundary>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <div className="min-w-0">
            <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_UPCOMING_SESSIONS')}>
              <TrainerDashboardUpcomingSessions />
            </TrainerDashboardOverviewSectionErrorBoundary>
          </div>
          <div className="min-w-0">
            <TrainerDashboardOverviewSectionErrorBoundary sectionName={t('TEXT_RECENT_PROGRESS')}>
              <TrainerDashboardRecentProgress />
            </TrainerDashboardOverviewSectionErrorBoundary>
          </div>
        </div>
      </div>
    </main>
  );
}
