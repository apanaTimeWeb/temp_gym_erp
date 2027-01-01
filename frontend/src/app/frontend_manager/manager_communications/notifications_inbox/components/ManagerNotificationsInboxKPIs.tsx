// RESPONSIBILITY: Renders ManagerNotificationsInboxKPIs's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { Bell, BellRing, AlertTriangle, CalendarClock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';

import { useManagerNotificationsInboxLogic } from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxLogic';
import { ManagerNotificationsInboxFormatNumber } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/ManagerNotificationsInboxFormatters';

/** @description KPI stat cards for the Notifications module with locale-aware numbering, loading skeletons, and live error surfacing. @dependencies Logic hook, ManagerStatCard primitive, and formatter. @edge-case Surfaces backend KPI errors instead of rendering fallback zeros and shows skeletons while loading. */
export default function ManagerNotificationsInboxKPIs() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const locale = useLocale();

  const { kpis, kpiPending, kpiError, retryKpis, reload } = useManagerNotificationsInboxLogic();

  if (kpiPending && !kpis) {
    return (
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4" aria-label={t('COPY_LOADING_NOTIFICATIONS')}>
        {[1, 2, 3, 4].map((index) => (
          <div key={`kpi-skeleton-${index}`} className="bg-card border border-border rounded-xl p-5 flex items-center gap-4 motion-safe:animate-pulse">
            <div className="w-12 h-12 rounded-xl bg-skeleton-highlight shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3 w-20 bg-skeleton-base rounded" />
              <div className="h-7 w-12 bg-skeleton-highlight rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (kpiError && !kpis) {
    return (
      <div
        role="alert"
        data-testid="manager_notifications-kpis-error"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
      >
        <p className="font-medium">{kpiError || t('TEXT_GENERIC_ERROR')}</p>
        <button
          type="button"
          data-testid="manager_notifications-kpis-retry"
          onClick={() => { void (retryKpis ? retryKpis() : reload()); }}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-primary-subtle motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_TRY_AGAIN_1')}
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <ManagerStatCard title={t('COPY_TOTAL')} value={ManagerNotificationsInboxFormatNumber(kpis?.total ?? 0, locale)} icon={Bell} iconBg="bg-surface-highlight" iconColor="text-text-secondary" />
      <ManagerStatCard title={t('COPY_UNREAD')} value={ManagerNotificationsInboxFormatNumber(kpis?.unread ?? 0, locale)} icon={BellRing} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
      <ManagerStatCard title={t('COPY_HIGH_PRIORITY')} value={ManagerNotificationsInboxFormatNumber(kpis?.highPriority ?? 0, locale)} icon={AlertTriangle} iconBg="bg-danger-bg" iconColor="text-danger-text" />
      <ManagerStatCard title={t('COPY_TODAY')} value={ManagerNotificationsInboxFormatNumber(kpis?.todayCount ?? 0, locale)} icon={CalendarClock} iconBg="bg-info-bg" iconColor="text-info-text" />
    </div>
  );
}
