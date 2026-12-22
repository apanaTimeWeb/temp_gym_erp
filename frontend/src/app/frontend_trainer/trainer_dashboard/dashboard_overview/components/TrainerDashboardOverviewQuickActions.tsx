"use client";
// RESPONSIBILITY: Renders Trainer dashboard navigation shortcuts using only declared module routes.
import { CalendarCheck, Dumbbell, Utensils, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { TRAINER_DASHBOARD_QUICK_ACTIONS } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/config/TrainerDashboardOverviewConstants';

export default function TrainerDashboardQuickActions() {
  const t = useTranslations('TRAINER_DASHBOARD');
  const iconMap = { workout: Dumbbell, attendance: CalendarCheck, members: Users, library: Utensils } as const;
  const badgeThemeMap = {
    primary: 'bg-primary-subtle border-border text-primary-text',
    success: 'bg-success-bg border-border text-success-text',
    info: 'bg-info-bg border-border text-info-text',
    warning: 'bg-warning-bg border-border text-warning-text',
  } as const;

  return (
    <div className="relative overflow-hidden h-full rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-warning" />
      <div className="relative flex items-center justify-between pb-3 mb-4 border-b border-border">
        <h2 className="font-bold text-text-primary text-lg">{t('TEXT_QUICK_ACTIONS')}</h2>
      </div>
      <div className="relative grid grid-cols-2 gap-3 flex-1">
        {TRAINER_DASHBOARD_QUICK_ACTIONS.map(({ href, labelKey, iconKey, tone }) => {
          const Icon = iconMap[iconKey];
          const badgeClass = badgeThemeMap[tone] ?? badgeThemeMap.primary;
          return (
            <Link
              key={href}
              href={href}
              className="min-h-24 flex flex-col items-center justify-center p-3.5 rounded-xl border border-border bg-surface-highlight hover:bg-surface-hover hover:border-border-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid={`trainer_dashboard-dashboard-quick-action-${href.split('/').pop() ?? 'root'}`}
            >
              <span className={`mb-2 p-2.5 rounded-xl border ${badgeClass}`}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-center text-text-primary leading-tight">{t(labelKey)}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
