"use client";
// RESPONSIBILITY: Renders recent member progress entries on the Trainer Dashboard with canonical deep links.
import { Activity, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import { TRAINER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/trainer_dashboard_overview.url_config';

export default function TrainerDashboardRecentProgress() {
  const t = useTranslations('TRAINER_DASHBOARD');
  const { data: stats } = useTrainerDashboardQuery();
  if (!stats?.recentMemberProgress) return null;

  const dotColors = ['bg-success', 'bg-info', 'bg-primary', 'bg-chart-secondary'];

  return (
    <div className="relative overflow-hidden h-full rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-success" />
      <div className="relative flex items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
        <h2 className="font-bold text-text-primary text-lg flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl border border-border bg-success-bg text-success-text shrink-0">
            <Activity size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="truncate">{t('TEXT_RECENT_PROGRESS')}</span>
        </h2>
      </div>

      <div className="relative space-y-3.5 flex-1">
        {stats.recentMemberProgress.length === 0 ? (
          <p className="text-text-secondary text-sm">{t('TEXT_NO_RECENT_MEMBER_PROGRESS')}</p>
        ) : (
          stats.recentMemberProgress.map((item, idx) => (
            <div key={item.id} className="flex flex-col gap-1.5 p-3 rounded-xl border border-border bg-surface-highlight hover:border-border-hover motion-safe:transition-colors">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dotColors[idx % dotColors.length] ?? 'bg-success'}`} aria-hidden="true" />
                  <Link
                    href={`${TRAINER_DASHBOARD_OVERVIEW_ROUTES.MEMBERS}?search=${encodeURIComponent(item.name)}`}
                    className="font-semibold text-sm text-text-primary hover:text-primary-text hover:underline truncate min-w-0"
                  >
                    {item.name}
                  </Link>
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border border-border bg-success-bg text-success-text shrink-0">
                  {item.time}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-text-secondary line-clamp-2 ps-4">{item.detail}</p>
            </div>
          ))
        )}
      </div>
      <div className="relative mt-4 pt-4 border-t border-border">
        <Link
          href={TRAINER_DASHBOARD_OVERVIEW_ROUTES.PROGRESS_TRACKING}
          className="min-h-11 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page text-sm text-on-primary font-bold flex items-center justify-center gap-1.5"
          data-testid="trainer_dashboard-dashboard-recent_progress_view"
        >
          <span>{t('TEXT_VIEW_ALL_PROGRESS')}</span>
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
