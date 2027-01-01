"use client";
// RESPONSIBILITY: Composes the notifications header, category cards, toolbar, feed list, error boundaries, and pagination states cleanly below 300 lines.
import { useMemo } from 'react';
import { BellRing, CheckCheck, Loader2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';

import TrainerAccountNotificationsCategorySummary from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsCategorySummary';
import TrainerNotificationsList from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsList';
import TrainerAccountNotificationsSectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsSectionErrorBoundary';
import TrainerAccountNotificationsToolbar from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsToolbar';
import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { useTrainerNotificationsLogic } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsLogic';
import {
  deriveTrainerNotificationCategoryCounts,
  filterTrainerNotifications,
} from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDerivations';

/** @description Composes the notifications workflow while delegating query/mutation state to useTrainerNotificationsLogic. */
export default function TrainerNotificationsContent() {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const {
    notifications, totalCount, unreadCount, isPending, isError, hasMore, loadingMore, loadMore,
    retry, retryPending, markAllAsRead, markAsRead, isOnline, offlineMessage,
    markAsReadPendingId, markAllAsReadPending,
    readFilter, setReadFilter, typeFilter, setTypeFilter,
    searchQuery, debouncedSearchQuery, setSearchQuery, clearFilters,
  } = useTrainerNotificationsLogic();

  const resolvedTotalCount = totalCount ?? notifications.length;

  const activeSearch = debouncedSearchQuery ?? searchQuery ?? '';
  const activeReadFilter = readFilter ?? 'all';
  const activeTypeFilter = typeFilter ?? 'ALL';

  const categoryCounts = useMemo(
    () => deriveTrainerNotificationCategoryCounts(notifications),
    [notifications],
  );

  const displayedNotifications = useMemo(
    () => filterTrainerNotifications(notifications, activeReadFilter, activeTypeFilter, activeSearch),
    [activeReadFilter, activeSearch, activeTypeFilter, notifications],
  );

  const hasActiveFilters = Boolean((searchQuery ?? '').trim()) || activeReadFilter !== 'all' || activeTypeFilter !== 'ALL';

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-6">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-info bg-info-bg px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-info-text">
                <BellRing size={18} strokeWidth={2} aria-hidden="true" />
                {t('TEXT_BADGE_NOTIFICATION_CENTER')}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  isOnline
                    ? 'border-success bg-success-bg text-success-text'
                    : 'border-warning bg-warning-bg text-warning-text'
                }`}
              >
                {isOnline ? <Wifi size={18} strokeWidth={2} aria-hidden="true" /> : <WifiOff size={18} strokeWidth={2} aria-hidden="true" />}
                {isOnline ? t('TEXT_STATUS_LIVE_SYNC') : t('TEXT_STATUS_OFFLINE')}
              </span>
            </div>
            <h1 className="text-page-title font-extrabold tracking-tight text-text-primary" data-testid="trainer_notifications-notifications-content_recent_activity">
              {t('TEXT_RECENT_ACTIVITY')}
            </h1>
            <p className="text-sm text-text-secondary">
              {isPending
                ? t('TEXT_LOADING_NOTIFICATIONS')
                : unreadCount > 0
                  ? t(unreadCount === 1 ? 'TEXT_UNREAD_COUNT_ONE' : 'TEXT_UNREAD_COUNT_MANY', { count: unreadCount })
                  : t('TEXT_ALL_CAUGHT_UP')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={retry}
              disabled={retryPending}
              aria-label={t('TEXT_REFRESH_ARIA')}
              title={t('TEXT_REFRESH_ARIA')}
              data-testid="trainer_notifications-refresh-button"
              className="min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-info bg-info-bg hover:bg-surface-hover text-sm font-semibold text-info-text cursor-pointer disabled:opacity-60 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <RefreshCw size={18} strokeWidth={2} className={retryPending ? 'motion-safe:animate-spin motion-reduce:hidden' : ''} aria-hidden="true" />
              <span>{retryPending ? t('TEXT_RETRYING') : t('TEXT_REFRESH')}</span>
            </button>

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={markAllAsReadPending}
                aria-busy={markAllAsReadPending}
                className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-warning bg-warning-bg hover:bg-surface-hover text-sm font-semibold text-warning-text motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
                data-testid="trainer_notifications-notifications-content_mark_all_as_read"
              >
                {markAllAsReadPending ? (
                  <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /><span>{t('TEXT_MARKING_ALL_AS_READ')}</span></>
                ) : (
                  <><CheckCheck size={18} strokeWidth={2} aria-hidden="true" /><span>{t('TEXT_MARK_ALL_AS_READ')}</span></>
                )}
              </button>
            )}
          </div>
        </div>

        <TrainerAccountNotificationsSectionErrorBoundary
          sectionName="categories"
          route={TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST}
        >
          <TrainerAccountNotificationsCategorySummary
            categoryCounts={categoryCounts}
            typeFilter={activeTypeFilter}
            onToggleTypeFilter={(type) => setTypeFilter(activeTypeFilter === type ? 'ALL' : type)}
          />
        </TrainerAccountNotificationsSectionErrorBoundary>

        {!isOnline && (
          <div role="status" aria-live="polite" className="border border-warning bg-warning-bg text-warning-text text-sm rounded-xl px-4 py-3" data-testid="trainer_notifications-notifications-content_offline">
            {offlineMessage}
          </div>
        )}

        {isError && (
          <div role="alert" className="border border-danger bg-danger-bg text-danger-text text-sm rounded-xl px-4 py-3" data-testid="trainer_notifications-notifications-content_error">
            <p>{t('TEXT_FAILED_TO_LOAD_NOTIFICATIONS_PLEASE_REFRESH')}</p>
            <button
              type="button"
              onClick={retry}
              disabled={retryPending}
              className="mt-3 min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-danger text-on-danger cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
              data-testid="trainer_notifications-retry-button"
            >
              {retryPending ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /><span>{t('TEXT_RETRYING')}</span></> : t('TEXT_RETRY')}
            </button>
          </div>
        )}

        <div className="space-y-4">
          <TrainerAccountNotificationsToolbar
            searchQuery={searchQuery ?? ''}
            onSearchChange={setSearchQuery}
            typeFilter={activeTypeFilter}
            onTypeFilterChange={setTypeFilter}
            readFilter={activeReadFilter}
            onReadFilterChange={setReadFilter}
            totalCount={resolvedTotalCount}
            unreadCount={unreadCount}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
          />

          {isPending ? (
            <div className="bg-card border border-border rounded-2xl shadow-card p-8 min-h-48 flex items-center justify-center gap-3 text-text-secondary" role="status" aria-live="polite" aria-busy="true" data-testid="trainer_notifications-notifications-content_loading">
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />
              <span>{t('TEXT_LOADING_NOTIFICATIONS')}</span>
            </div>
          ) : (!isError || notifications.length > 0) ? (
            <TrainerAccountNotificationsSectionErrorBoundary
              sectionName="feed"
              route={TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST}
            >
              <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
                <div aria-live="polite" className="px-4 sm:px-6 py-3 border-b border-border bg-surface-highlight flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-text-secondary">
                  <span>{t('TEXT_SHOWING_COUNT', { shown: displayedNotifications.length, total: resolvedTotalCount })}</span>
                  <span>{unreadCount > 0 ? t('TEXT_UNREAD_REMAINING', { count: unreadCount }) : t('TEXT_ALL_CAUGHT_UP')}</span>
                </div>
                <TrainerNotificationsList
                  notifications={displayedNotifications}
                  onMarkAsRead={markAsRead}
                  pendingNotificationId={markAsReadPendingId}
                  hasActiveFilters={hasActiveFilters}
                  onClearFilters={clearFilters}
                />
              </div>
            </TrainerAccountNotificationsSectionErrorBoundary>
          ) : null}
        </div>

        {hasMore && notifications.length > 0 && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="min-h-11 min-w-36 flex items-center justify-center gap-2 px-6 text-sm font-semibold text-text-primary bg-card border border-border rounded-xl hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer"
              data-testid="trainer_notifications-load-more-button"
            >
              {loadingMore ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /><span>{t('TEXT_LOADING')}</span></> : t('TEXT_LOAD_MORE')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
