"use client";
// RESPONSIBILITY: Owns the notifications page interaction surface: mark-read, mark-all-read, pagination, and error presentation.
import { useMemo, useState } from 'react';
import { BellRing, CalendarCheck, CheckCheck, Dumbbell, Loader2, RefreshCw, Search, Users, Wifi, WifiOff, X } from 'lucide-react';

import { useTranslations } from 'next-intl';

import TrainerNotificationsList from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsList';

import { useTrainerNotificationsLogic } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsLogic';
import type { TrainerNotificationsTrainerNotificationType } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

type NotificationCategoryFilter = 'ALL' | TrainerNotificationsTrainerNotificationType;

const CATEGORY_CARDS: Array<{
  type: TrainerNotificationsTrainerNotificationType;
  title: string;
  icon: typeof Users;
  accentClass: string;
  activeRingClass: string;
}> = [
  {
    type: 'MEMBER',
    title: 'Member Alerts',
    icon: Users,
    accentClass: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-300',
    activeRingClass: 'border-sky-500/60 ring-2 ring-sky-500/20',
  },
  {
    type: 'WORKOUT',
    title: 'Workouts & Plans',
    icon: Dumbbell,
    accentClass: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    activeRingClass: 'border-emerald-500/60 ring-2 ring-emerald-500/20',
  },
  {
    type: 'ATTENDANCE',
    title: 'Attendance & Shifts',
    icon: CalendarCheck,
    accentClass: 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300',
    activeRingClass: 'border-amber-500/60 ring-2 ring-amber-500/20',
  },
  {
    type: 'SYSTEM',
    title: 'System & Updates',
    icon: BellRing,
    accentClass: 'border-violet-500/30 bg-violet-500/12 text-violet-600 dark:text-violet-300',
    activeRingClass: 'border-violet-500/60 ring-2 ring-violet-500/20',
  },
];

/**
 * @description Owns the notifications page interaction surface: mark-read, mark-all-read, pagination, and error presentation.
 * @dependencies Consumes owning-module props/state and localized UI configuration.
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
export default function TrainerNotificationsContent() {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [typeFilter, setTypeFilter] = useState<NotificationCategoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const {
    notifications,
    unreadCount,
    isPending,
    isError,
    hasMore,
    loadingMore,
    loadMore,
    retry,
    retryPending,
    markAllAsRead,
    markAsRead,
    isOnline,
    offlineMessage,
    markAsReadPendingId,
    markAllAsReadPending,
  } = useTrainerNotificationsLogic();

  const categoryCounts = useMemo(() => {
    const counts: Record<TrainerNotificationsTrainerNotificationType, { total: number; unread: number }> = {
      MEMBER: { total: 0, unread: 0 },
      WORKOUT: { total: 0, unread: 0 },
      ATTENDANCE: { total: 0, unread: 0 },
      SYSTEM: { total: 0, unread: 0 },
    };
    for (const item of notifications) {
      const key = item.type ?? 'SYSTEM';
      counts[key].total += 1;
      if (item.unread) counts[key].unread += 1;
    }
    return counts;
  }, [notifications]);

  const displayedNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        if (readFilter === 'unread' && !n.unread) return false;
        if (typeFilter !== 'ALL' && (n.type ?? 'SYSTEM') !== typeFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return n.text.toLowerCase().includes(q) || (n.type?.toLowerCase().includes(q) ?? false);
        }
        return true;
      }),
    [notifications, readFilter, searchQuery, typeFilter],
  );

  const hasActiveFilters = Boolean(searchQuery.trim()) || readFilter !== 'all' || typeFilter !== 'ALL';
  const clearFilters = () => {
    setSearchQuery('');
    setReadFilter('all');
    setTypeFilter('ALL');
  };

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-6">
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-card dark:bg-gradient-to-br dark:from-[#1B2338] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#38BDF8] via-[#F59E0B] to-[#10B981]" />
          <div className="relative space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                <BellRing size={12} aria-hidden="true" />
                Notification Center
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  isOnline
                    ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                    : 'border-amber-500/35 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                }`}
              >
                {isOnline ? <Wifi size={12} aria-hidden="true" /> : <WifiOff size={12} aria-hidden="true" />}
                {isOnline ? 'Live sync active' : 'Offline'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary" data-testid="trainer_notifications-notifications-content_recent_activity">
              {t("TEXT_RECENT_ACTIVITY")}
            </h1>
            <p className="text-sm text-secondary">
              {isPending
                ? t("TEXT_LOADING_NOTIFICATIONS")
                : unreadCount > 0
                  ? t(unreadCount === 1 ? 'TEXT_UNREAD_COUNT_ONE' : 'TEXT_UNREAD_COUNT_MANY', { count: unreadCount })
                  : t("TEXT_ALL_CAUGHT_UP")}
            </p>
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={retry}
              disabled={retryPending}
              aria-label="Refresh notifications"
              title="Refresh notifications"
              data-testid="trainer_notifications-refresh-button"
              className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-sky-500/35 bg-sky-500/15 hover:bg-sky-500/25 text-sm font-semibold text-sky-600 dark:text-sky-300 cursor-pointer disabled:opacity-60 transition-colors"
            >
              <RefreshCw size={16} className={retryPending ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>Refresh</span>
            </button>

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={markAllAsReadPending}
                className="h-11 min-h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-amber-500/35 bg-amber-500/15 hover:bg-amber-500/25 text-sm font-semibold text-amber-600 dark:text-amber-300 motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:ease-in-out motion-safe:active:scale-95 disabled:opacity-60 cursor-pointer"
                data-testid="trainer_notifications-notifications-content_mark_all_as_read"
              >
                {markAllAsReadPending ? (
                  <>
                    <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" strokeWidth={2} />
                    <span>{t("TEXT_MARKING_ALL_AS_READ")}</span>
                  </>
                ) : (
                  <>
                    <CheckCheck size={16} aria-hidden="true" strokeWidth={2} />
                    <span>{t("TEXT_MARK_ALL_AS_READ")}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Notification category breakdown">
          {CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            const stats = categoryCounts[card.type];
            const isSelected = typeFilter === card.type;
            return (
              <button
                key={card.type}
                type="button"
                onClick={() => setTypeFilter((prev) => (prev === card.type ? 'ALL' : card.type))}
                aria-pressed={isSelected}
                className={`text-start rounded-2xl border bg-card p-4 shadow-card transition-all cursor-pointer hover:bg-surface-hover ${
                  isSelected ? card.activeRingClass : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`h-9 w-9 rounded-xl border flex items-center justify-center ${card.accentClass}`}>
                    <Icon size={17} strokeWidth={2} aria-hidden="true" />
                  </div>
                  {stats.unread > 0 ? (
                    <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                      {stats.unread} new
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-secondary">Clear</span>
                  )}
                </div>
                <p className="text-xs font-medium text-secondary">{card.title}</p>
                <p className="text-xl font-extrabold text-text-primary mt-0.5 tabular-nums">{stats.total}</p>
              </button>
            );
          })}
        </div>

        {!isOnline && (
          <div role="status" className="bg-warning-bg text-warning text-sm rounded-xl px-4 py-3" data-testid="trainer_notifications-notifications-content_offline">
            {offlineMessage}
          </div>
        )}

        {isError && (
          <div role="alert" className="bg-danger-bg text-danger text-sm rounded-xl px-4 py-3" data-testid="trainer_notifications-notifications-content_error">
            <p>{t('TEXT_FAILED_TO_LOAD_NOTIFICATIONS_PLEASE_REFRESH')}</p>
            <button type="button" onClick={retry} disabled={retryPending} className="mt-3 min-h-11 min-w-24 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-danger text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95" data-testid="trainer_notifications-trainernotificationscontent-button_2">
              {retryPending ? <><Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" strokeWidth={2} /> {t('TEXT_RETRYING')}</> : t('TEXT_RETRY')}
            </button>
          </div>
        )}

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-sky-500" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications by message or type..."
                aria-label="Search notifications"
                data-testid="trainer_notifications-search-input"
                className="h-11 min-h-11 w-full rounded-xl border border-border bg-input ps-10 pe-9 py-2 text-sm text-text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear notification search"
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-text-primary p-1 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as NotificationCategoryFilter)}
                aria-label="Filter notifications by category"
                className="h-11 min-h-11 rounded-xl border border-border bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                <option value="MEMBER">Member Alerts</option>
                <option value="WORKOUT">Workouts & Plans</option>
                <option value="ATTENDANCE">Attendance & Shifts</option>
                <option value="SYSTEM">System & Updates</option>
              </select>

              <div className="h-11 min-h-11 flex items-center rounded-xl border border-border bg-input p-1">
                <button
                  type="button"
                  onClick={() => setReadFilter('all')}
                  aria-pressed={readFilter === 'all'}
                  className={`h-9 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${readFilter === 'all' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-text-primary'}`}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReadFilter('unread')}
                  aria-pressed={readFilter === 'unread'}
                  className={`h-9 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${readFilter === 'unread' ? 'bg-primary text-on-primary shadow-sm' : 'text-secondary hover:text-text-primary'}`}
                >
                  Unread ({unreadCount})
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-11 min-h-11 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-border bg-input hover:bg-surface-hover text-sm font-medium text-text-primary transition-colors cursor-pointer"
                >
                  <X size={14} aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {isPending ? (
            <div className="bg-card border border-border rounded-2xl shadow-card p-8 flex items-center justify-center gap-3 text-secondary" role="status" aria-live="polite" aria-busy="true" data-testid="trainer_notifications-notifications-content_loading">
              <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
              {t('TEXT_LOADING_NOTIFICATIONS')}
            </div>
          ) : (!isError || notifications.length > 0) ? (
            <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
              <div className="px-4 sm:px-6 py-3 border-b border-border bg-slate-100/70 dark:bg-[#152038]/80 flex items-center justify-between text-xs font-semibold text-secondary">
                <span>
                  Showing {displayedNotifications.length} of {notifications.length} notifications
                </span>
                <span>{unreadCount > 0 ? `${unreadCount} unread remaining` : 'All caught up'}</span>
              </div>
              <TrainerNotificationsList
                notifications={displayedNotifications}
                onMarkAsRead={markAsRead}
                pendingNotificationId={markAsReadPendingId}
                hasActiveFilters={hasActiveFilters && notifications.length > 0}
                onClearFilters={clearFilters}
              />
            </div>
          ) : null}
        </div>

        {hasMore && notifications.length > 0 && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="h-11 min-h-11 flex items-center gap-2 px-6 text-sm font-semibold text-text-primary bg-card border border-border rounded-xl hover:bg-surface-hover motion-safe:transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer"
              data-testid="trainer_notifications-trainernotificationscontent-button_4"
            >
              {loadingMore ? (
                <><Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" strokeWidth={2} /> {t("TEXT_LOADING")}</>
              ) : (
                t('TEXT_LOAD_MORE')
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
