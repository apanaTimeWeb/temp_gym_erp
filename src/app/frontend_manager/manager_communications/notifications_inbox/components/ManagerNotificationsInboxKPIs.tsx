// RESPONSIBILITY: Renders ManagerNotificationsInboxKPIs's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { Bell, BellRing, AlertTriangle, CalendarClock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerStatCard from '@/components/ui/manager_stat_card/ManagerStatCard';

import { useManagerNotificationsInboxLogic } from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxLogic';
import { ManagerNotificationsInboxFormatNumber } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/ManagerNotificationsInboxFormatters';

/** @description KPI stat cards for the Notifications module with locale-aware numbering. @dependencies Logic hook, ManagerStatCard primitive, and formatter. @edge-case Falls back cleanly to zero when KPIs are initially pending. */
export default function ManagerNotificationsInboxKPIs() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const locale = useLocale();

  const { kpis } = useManagerNotificationsInboxLogic();

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <ManagerStatCard title={t('COPY_TOTAL')} value={ManagerNotificationsInboxFormatNumber(kpis?.total ?? 0, locale)} icon={Bell} iconBg="bg-surface-highlight" iconColor="text-text-secondary" />
      <ManagerStatCard title={t('COPY_UNREAD')} value={ManagerNotificationsInboxFormatNumber(kpis?.unread ?? 0, locale)} icon={BellRing} iconBg="bg-primary-subtle" iconColor="text-primary-text" />
      <ManagerStatCard title={t('COPY_HIGH_PRIORITY')} value={ManagerNotificationsInboxFormatNumber(kpis?.highPriority ?? 0, locale)} icon={AlertTriangle} iconBg="bg-danger-bg" iconColor="text-danger-text" />
      <ManagerStatCard title={t('COPY_TODAY')} value={ManagerNotificationsInboxFormatNumber(kpis?.todayCount ?? 0, locale)} icon={CalendarClock} iconBg="bg-info-bg" iconColor="text-info-text" />
    </div>
  );
}
