"use client";
// RESPONSIBILITY: Renders membership distribution returned by the Dashboard server contract.
import { Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import TrainerDashboardEmptyState from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/components/TrainerDashboardOverviewEmptyState';
import { useTrainerDashboardQuery } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/hooks/useTrainerDashboardOverviewQuery';
import { TrainerDashboardFormatNumber } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewFormatNumber';

export default function TrainerDashboardMembershipDistribution() {
  const locale = useLocale();
  const t = useTranslations('TRAINER_DASHBOARD');
  const { data: stats } = useTrainerDashboardQuery();
  if (!stats) return null;

  const data = stats.membersByPlan ?? [];
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const barColors = ['text-primary-text', 'text-info-text', 'text-success-text', 'text-chart-secondary', 'text-warning-text'];
  const pillColors = [
    'border-border bg-primary-subtle text-primary-text',
    'border-border bg-info-bg text-info-text',
    'border-border bg-success-bg text-success-text',
    'border-border bg-purple-bg text-purple-text',
    'border-border bg-warning-bg text-warning-text',
  ];

  return (
    <div className="relative overflow-hidden h-full rounded-2xl border border-border bg-card p-5 min-h-72 shadow-card flex flex-col">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-chart-secondary" />
      <div className="relative flex items-center justify-between gap-2 pb-3 mb-4 border-b border-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-2 rounded-xl border border-border bg-purple-bg text-purple-text shrink-0">
            <Users size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="font-bold text-text-primary truncate">{t('TEXT_MEMBERSHIP_DISTRIBUTION')}</h2>
        </div>
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border border-border bg-purple-bg text-purple-text tabular-nums shrink-0">
          {TrainerDashboardFormatNumber(total, locale)}
        </span>
      </div>
      {data.length === 0 || total === 0 ? (
        <TrainerDashboardEmptyState type="memberships" />
      ) : (
        <div className="relative space-y-4 my-auto">
          {data.map((item, idx) => {
            const percentage = Math.round((item.count / total) * 100);
            const barClass = barColors[idx % barColors.length] ?? 'text-primary-text';
            const pillClass = pillColors[idx % pillColors.length] ?? 'border-border bg-primary-subtle text-primary-text';
            return (
              <div key={item.plan}>
                <div className="flex justify-between items-center gap-2 text-sm mb-1.5">
                  <span className="text-text-primary font-semibold truncate">{item.plan}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full border tabular-nums shrink-0 ${pillClass}`}>
                    {percentage}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-input border border-border overflow-hidden" aria-hidden="true">
                  <svg viewBox="0 0 100 1" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
                    <rect width={percentage} height="1" fill="currentColor" className={barClass} />
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
