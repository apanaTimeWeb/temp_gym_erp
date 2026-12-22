"use client";
// RESPONSIBILITY: Renders the KPI metric stat cards on the dashboard using live data from the Dashboard TanStack Query response.
import { Users, CalendarCheck, Clock, Dumbbell } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import { TrainerDashboardFormatNumber } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewFormatNumber';
import TrainerInfrastructureStatCard from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewTrainerInfrastructureStatCard';
import { TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';

export default function TrainerDashboardKPIs() {
  const locale = useLocale();
  const t = useTranslations('TRAINER_DASHBOARD');
  const searchParams = useSearchParams();
  const range = searchParams.get('range') ?? 'this_month';
  const { data: stats } = useTrainerDashboardQuery();
  if (!stats) return null;

  const rangeLabels: Record<string, string> = {
    this_month: t('TEXT_THIS_MONTH'),
    last_month: t('TEXT_LAST_MONTH'),
    last_3_months: t('TEXT_LAST_3_MONTHS'),
    last_6_months: t('TEXT_LAST_6_MONTHS'),
    this_year: t('TEXT_THIS_YEAR'),
    custom: t('TEXT_CUSTOM'),
  };
  const activeRangeText = rangeLabels[range] ?? t('TEXT_THIS_MONTH');

  const sessionsTitle = range === 'this_month' ? t('TEXT_TODAYS_SESSIONS') : t('TEXT_RANGE_SESSIONS', { range: activeRangeText });
  const attendanceTitle = range === 'this_month' ? t('TEXT_TODAYS_ATTENDANCE') : t('TEXT_RANGE_ATTENDANCE', { range: activeRangeText });
  const attendanceChange = range === 'this_month' ? t('TEXT_MEMBERS_PRESENT_TODAY') : t('TEXT_RANGE_CHECKINS', { range: activeRangeText });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
      <TrainerInfrastructureStatCard
        title={sessionsTitle}
        value={TrainerDashboardFormatNumber(stats.todaysSessions, locale)}
        change={t('TEXT_COMPLETED_OF', { completed: stats.completedSessions, total: stats.todaysSessions })}
        changeType="neutral"
        icon={Clock}
        iconBg="bg-primary-subtle"
        iconColor="text-primary-text"
        href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.SESSIONS}
      />
      <TrainerInfrastructureStatCard
        title={t('TEXT_MY_MEMBERS')}
        value={TrainerDashboardFormatNumber(stats.myMembersCount, locale)}
        change={t('TEXT_ASSIGNED_TO_YOU')}
        changeType="neutral"
        icon={Users}
        iconBg="bg-info-bg"
        iconColor="text-info-text"
        href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.MEMBERS}
      />
      <TrainerInfrastructureStatCard
        title={attendanceTitle}
        value={TrainerDashboardFormatNumber(stats.todaysAttendance, locale)}
        change={attendanceChange}
        changeType="neutral"
        icon={CalendarCheck}
        iconBg="bg-success-bg"
        iconColor="text-success-text"
        href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.ATTENDANCE}
      />
      <TrainerInfrastructureStatCard
        title={t('TEXT_PENDING_PLANS')}
        value={TrainerDashboardFormatNumber(stats.pendingWorkoutPlans, locale)}
        change={t('TEXT_WORKOUT_PLANS_TO_CREATE')}
        changeType="down"
        icon={Dumbbell}
        iconBg="bg-warning-bg"
        iconColor="text-warning-text"
        href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.WORKOUT}
      />
    </div>
  );
}
