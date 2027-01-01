"use client";
// RESPONSIBILITY: Renders upcoming scheduled training sessions on the Trainer Dashboard.
import { Clock, Calendar } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import { TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';

export default function TrainerDashboardUpcomingSessions() {
  const t = useTranslations('TRAINER_DASHBOARD');
  const { data: stats } = useTrainerDashboardQuery();
  if (!stats?.upcomingSessions) return null;

  const avatarThemes = [
    'border-border bg-primary-subtle text-primary-text',
    'border-border bg-info-bg text-info-text',
    'border-border bg-success-bg text-success-text',
    'border-border bg-purple-bg text-purple-text',
  ];

  return (
    <div className="relative overflow-hidden h-full rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-info" />
      <div className="relative flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
        <h2 className="font-bold text-text-primary text-lg flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl border border-border bg-info-bg text-info-text shrink-0">
            <Calendar size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="truncate">{t('TEXT_UPCOMING_SESSIONS')}</span>
        </h2>
        <Link
          href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.SCHEDULE}
          className="min-h-11 inline-flex items-center motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page text-xs px-3 py-1.5 rounded-xl border border-border bg-primary-subtle text-primary-text font-bold hover:bg-surface-hover shrink-0"
          data-testid="trainer_dashboard-dashboard-upcoming_sessions_view"
        >
          {t('TEXT_VIEW_SCHEDULE')}
        </Link>
      </div>

      <div className="relative space-y-3 flex-1">
        {stats.upcomingSessions.length === 0 ? (
          <p className="text-text-secondary text-sm">{t('TEXT_NO_UPCOMING_SESSIONS_TODAY')}</p>
        ) : (
          stats.upcomingSessions.map((session, idx) => (
            <div key={session.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-border bg-surface-highlight hover:border-border-hover motion-safe:transition-colors motion-safe:duration-base">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold shrink-0 ${avatarThemes[idx % avatarThemes.length] ?? 'border-border bg-primary-subtle text-primary-text'}`} aria-hidden="true">
                  {(session.name.trim().charAt(0) || '?').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <Link
                    href={`${TRAINER_DASHBOARD_OVERVIEW_ROUTES.MEMBERS}?search=${encodeURIComponent(session.name)}`}
                    className="font-semibold text-text-primary text-sm hover:text-primary-text hover:underline truncate block"
                  >
                    {session.name}
                  </Link>
                  <p className="text-xs text-text-secondary truncate">{session.type}</p>
                </div>
              </div>
              <div className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-info-text border border-border bg-info-bg px-3 py-1.5 rounded-xl shrink-0 tabular-nums">
                <Clock size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
                <span>{session.time}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
