// RESPONSIBILITY: Renders the notifications inbox list, filters, and read/delete actions; transport and persistence remain in hooks.
'use client';
import { Search, CheckCheck, Trash2, CheckCircle, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import ManagerNotificationsInboxEmptyState from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxEmptyState';

import {
  NOTIFICATION_STATUS_VALUES,
  NOTIFICATION_TYPE_STYLES,
  NOTIFICATION_PRIORITY_STYLES,
  NOTIFICATION_TYPE_OPTIONS,
  NOTIFICATION_PRIORITY_OPTIONS,
  NOTIFICATION_STATUS_OPTIONS,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/constants/manager_notifications_inbox_shared.constants';
import { useManagerNotificationsInboxLogic } from '@/app/frontend_manager/manager_communications/notifications_inbox/hooks/useManagerNotificationsInboxLogic';
import { ManagerNotificationsInboxFormatDate } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/ManagerNotificationsInboxFormatters';

const TYPE_LABEL_KEYS = {
  PAYMENT: 'TYPE_PAYMENT',
  EXPIRY: 'TYPE_EXPIRY',
  ATTENDANCE: 'TYPE_ATTENDANCE',
  INQUIRY: 'TYPE_INQUIRY',
  ANNOUNCEMENT: 'TYPE_ANNOUNCEMENT',
  SYSTEM: 'TYPE_SYSTEM',
} as const;

const PRIORITY_LABEL_KEYS = {
  HIGH: 'PRIORITY_HIGH',
  MEDIUM: 'PRIORITY_MEDIUM',
  LOW: 'PRIORITY_LOW',
} as const;

const STATUS_LABEL_KEYS = {
  UNREAD: 'STATUS_UNREAD',
  READ: 'STATUS_READ',
} as const;

/** @description Renders filterable notifications inbox with loading skeletons, real backend error recovery, empty state, and accessible actions. @dependencies Logic hook, localized copy, shared style constants, and locale-aware date formatter. @edge-case Displays exact backend domain error message when query fails and preserves 44x44px touch targets across breakpoints. */
export default function ManagerNotificationsInboxTable() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const locale = useLocale();

  const {
    notifications,
    isPending,
    isError,
    errorMessage,
    saving,
    search,
    setSearch,
    typeFilter,
    setTypeFilter,
    priorityFilter,
    setPriorityFilter,
    statusFilter,
    setStatusFilter,
    hasActiveFilters,
    resetFilters,
    handleMarkRead,
    handleMarkAllRead,
    handleDelete,
    retryList,
    reload,
  } = useManagerNotificationsInboxLogic();

  const renderListBody = () => {
    if (isPending) {
      return (
        <ul aria-label={t('COPY_LOADING_NOTIFICATIONS')} className="divide-y divide-border">
          {[1, 2, 3, 4, 5].map((skeletonRow) => (
            <li key={`notification-skeleton-row-${skeletonRow}`} className="flex items-start gap-4 px-5 py-4 motion-safe:animate-pulse">
              <span className="mt-1.5 h-2.5 w-2.5 rounded-full bg-skeleton-base" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-28 rounded bg-skeleton-base" />
                <div className="h-4 w-56 max-w-full rounded bg-skeleton-highlight" />
                <div className="h-3 w-72 max-w-full rounded bg-skeleton-base" />
              </div>
            </li>
          ))}
        </ul>
      );
    }

    if (isError) {
      return (
        <div className="py-16 px-4 text-center space-y-3" role="alert">
          <p className="text-sm font-medium text-danger-text">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
          <button
            data-testid="manager_notifications-manager-notifications-table-reload"
            type="button"
            onClick={() => { void (retryList ? retryList() : reload()); }}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-primary-text hover:bg-primary-subtle motion-safe:transition-[background-color,border-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_TRY_AGAIN_1')}
          </button>
        </div>
      );
    }

    if (notifications.length === 0) {
      return <ManagerNotificationsInboxEmptyState isFiltered={hasActiveFilters} onResetFilters={resetFilters} />;
    }

    return (
      <ul className="divide-y divide-border">
        {notifications.map((n, mapIndex) => {
          const typeStyle = NOTIFICATION_TYPE_STYLES[n.type] ?? NOTIFICATION_TYPE_STYLES['SYSTEM'] ?? { bg: 'bg-input', text: 'text-text-secondary', label: n.type };
          const priorityStyle = NOTIFICATION_PRIORITY_STYLES[n.priority] ?? { bg: 'bg-input', text: 'text-text-secondary' };
          const isUnread = n.status === NOTIFICATION_STATUS_VALUES[0];

          return (
            <li
              key={n.id}
              className={`group flex items-start gap-4 px-5 py-4 motion-safe:transition-colors motion-safe:duration-base ease-in-out hover:bg-primary-subtle ${
                isUnread ? 'bg-primary-subtle' : ''
              }`}
            >
              <div className="mt-1.5 shrink-0">
                {isUnread ? (
                  <span role="img" aria-label={t('COPY_UNREAD_NOTIFICATION')} data-testid={`manager_communications-managernotificationsinboxtable-unread-${n.id}`} className="block w-2.5 h-2.5 rounded-full bg-primary" />
                ) : (
                  <span role="img" aria-label={t('COPY_READ')} data-testid={`manager_communications-managernotificationsinboxtable-read-${n.id}`} className="block w-2.5 h-2.5 rounded-full bg-transparent border border-border" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span data-testid={`manager_communications-managernotificationsinboxtable-type-${n.id}`} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${typeStyle.bg} ${typeStyle.text}`}>{n.type in TYPE_LABEL_KEYS ? t(TYPE_LABEL_KEYS[n.type as keyof typeof TYPE_LABEL_KEYS]) : typeStyle.label}</span>
                  <span data-testid={`manager_communications-managernotificationsinboxtable-priority-${n.id}`} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${priorityStyle.bg} ${priorityStyle.text}`}>{n.priority in PRIORITY_LABEL_KEYS ? t(PRIORITY_LABEL_KEYS[n.priority as keyof typeof PRIORITY_LABEL_KEYS]) : n.priority}</span>
                  {n.memberName && <span className="text-xs text-text-secondary">— {n.memberName}</span>}
                </div>
                <p className={`text-sm font-semibold ${isUnread ? 'text-text-primary' : 'text-text-secondary'}`}>{n.title}</p>
                <p className="text-xs text-text-secondary mt-0.5 line-clamp-2">{n.message}</p>
                <p className="text-xs text-text-secondary mt-1">{ManagerNotificationsInboxFormatDate(n.createdAt, locale)}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isUnread && (
                  <button
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-success-bg text-text-secondary hover:text-success-text disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                    data-testid={`manager_notifications-notifications-managernotificationstable-button-mark-as-read-${mapIndex}`}
                    onClick={() => { void handleMarkRead(n.id); }}
                    disabled={saving}
                    title={t('COPY_MARK_AS_READ')}
                    aria-label={t('TEXT_MARK_NOTIFICATION_READ', { value: n.title })}
                    type="button"
                  >
                    <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
                <button
                  className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-danger-bg text-text-secondary hover:text-danger-text disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                  data-testid={`manager_notifications-notifications-managernotificationstable-button-dismiss-${mapIndex}`}
                  onClick={() => { void handleDelete(n.id); }}
                  disabled={saving}
                  title={t('COPY_DISMISS')}
                  aria-label={t('TEXT_DISMISS_NOTIFICATION', { value: n.title })}
                  type="button"
                >
                  <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden shadow-card">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border-b border-border">
        <div className="relative w-full sm:w-72">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            className="w-full min-h-11 ps-9 pe-11 py-2 text-sm bg-input border border-border rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary"
            data-testid="manager_notifications-manager-notifications-table-input-text"
            type="text"
            placeholder={t('COPY_SEARCH_NOTIFICATIONS')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t('COPY_SEARCH_NOTIFICATIONS')}
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('COPY_CLEAR_SEARCH')}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
          <select
            className="min-h-11 flex-1 sm:flex-none px-3 py-2 bg-input border border-border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary"
            data-testid="manager_notifications-manager-notifications-table-select-option-1"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t('TEXT_FILTER_NOTIFICATION_TYPE')}
          >
            {NOTIFICATION_TYPE_OPTIONS.map((o, mapIndex) => (
              <option key={o} value={o} data-testid={`manager_notifications-managernotificationstable-select-type-option-${mapIndex}`}>
                {o === 'ALL' ? t('COPY_ALL_TYPES') : (o in TYPE_LABEL_KEYS ? t(TYPE_LABEL_KEYS[o as keyof typeof TYPE_LABEL_KEYS]) : o)}
              </option>
            ))}
          </select>
          <select
            className="min-h-11 flex-1 sm:flex-none px-3 py-2 bg-input border border-border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary"
            data-testid="manager_notifications-manager-notifications-table-select-option-2"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label={t('TEXT_FILTER_NOTIFICATION_PRIORITY')}
          >
            {NOTIFICATION_PRIORITY_OPTIONS.map((o, mapIndex) => (
              <option key={o} value={o} data-testid={`manager_notifications-managernotificationstable-select-priority-option-${mapIndex}`}>
                {o === 'ALL' ? t('COPY_ALL_PRIORITY') : (o in PRIORITY_LABEL_KEYS ? t(PRIORITY_LABEL_KEYS[o as keyof typeof PRIORITY_LABEL_KEYS]) : o)}
              </option>
            ))}
          </select>
          <select
            className="min-h-11 flex-1 sm:flex-none px-3 py-2 bg-input border border-border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:border-primary"
            data-testid="manager_notifications-manager-notifications-table-select-option-3"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={t('TEXT_FILTER_NOTIFICATION_STATUS')}
          >
            {NOTIFICATION_STATUS_OPTIONS.map((o, mapIndex) => (
              <option key={o} value={o} data-testid={`manager_notifications-managernotificationstable-select-status-option-${mapIndex}`}>
                {o === 'ALL' ? t('COPY_ALL_STATUS') : (o in STATUS_LABEL_KEYS ? t(STATUS_LABEL_KEYS[o as keyof typeof STATUS_LABEL_KEYS]) : o)}
              </option>
            ))}
          </select>
          <button
            data-testid="manager_notifications-manager-notifications-table-mark-all-read"
            onClick={() => { void handleMarkAllRead(); }}
            disabled={saving}
            aria-busy={saving}
            className="min-h-11 min-w-32 flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-primary text-on-primary motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            type="button"
          >
            <CheckCheck size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_MARK_ALL_READ')}
          </button>
        </div>
      </div>

      {renderListBody()}
    </div>
  );
}
