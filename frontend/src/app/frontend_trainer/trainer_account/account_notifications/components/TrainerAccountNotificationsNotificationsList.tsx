"use client";
// RESPONSIBILITY: Renders the notification list with safe action links, virtualization (>50 items), and keyboard/touch-accessible read actions.
// DATA FLOW: TrainerNotificationsMain -> TrainerNotificationsList -> TrainerNotificationsEmptyState.
// ROLE BOUNDARY: Deleting notifications is FORBIDDEN for trainer role. See forbidden documentation.
import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { BellRing, CalendarCheck, Check, CheckCheck, ChevronRight, Clock, Dumbbell, Loader2, RotateCcw, SearchX, Users } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import TrainerNotificationsEmptyState from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsEmptyState';
import { formatTrainerNotificationTime } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDateFormatters';
import { isSafeInternalActionUrl } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsUrlSafety';
import type { TrainerNotificationsListProps } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsListProps';
import type {
  TrainerNotificationsTrainerNotificationItem,
  TrainerNotificationsTrainerNotificationType,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const VIRTUALIZATION_THRESHOLD = 50;
const ESTIMATED_ROW_HEIGHT_PX = 104;

const TYPE_META: Record<
  TrainerNotificationsTrainerNotificationType,
  { labelKey: string; icon: typeof Users; iconBoxClass: string; badgeClass: string }
> = {
  MEMBER: { labelKey: 'TEXT_TAG_MEMBER', icon: Users, iconBoxClass: 'border-info bg-info-bg text-info-text', badgeClass: 'border-info bg-info-bg text-info-text' },
  WORKOUT: { labelKey: 'TEXT_TAG_WORKOUT', icon: Dumbbell, iconBoxClass: 'border-success bg-success-bg text-success-text', badgeClass: 'border-success bg-success-bg text-success-text' },
  ATTENDANCE: { labelKey: 'TEXT_TAG_ATTENDANCE', icon: CalendarCheck, iconBoxClass: 'border-warning bg-warning-bg text-warning-text', badgeClass: 'border-warning bg-warning-bg text-warning-text' },
  SYSTEM: { labelKey: 'TEXT_TAG_SYSTEM', icon: BellRing, iconBoxClass: 'border-border bg-purple-bg text-purple-text', badgeClass: 'border-border bg-purple-bg text-purple-text' },
};

function NotificationRow({
  item,
  locale,
  pendingNotificationId,
  onMarkAsRead,
}: {
  item: TrainerNotificationsTrainerNotificationItem;
  locale: string;
  pendingNotificationId?: string | null;
  onMarkAsRead: (id: string) => void;
}) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const meta = item.type ? TYPE_META[item.type] : TYPE_META.SYSTEM;
  const Icon = meta.icon;
  const safeActionUrl = isSafeInternalActionUrl(item.actionUrl) ? item.actionUrl : null;
  const isRowPending = pendingNotificationId === item.id;

  return (
    <div
      className={`group border-s-4 px-4 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 motion-safe:transition-colors motion-safe:duration-fast ${
        item.unread
          ? 'border-s-warning bg-surface-highlight hover:bg-surface-hover'
          : 'border-s-transparent bg-card hover:bg-surface-hover'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <div
          className={`relative h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.iconBoxClass}`}
          aria-hidden="true"
        >
          <Icon size={18} strokeWidth={2} />
          {item.unread && (
            <span className="absolute -top-1 -end-1 h-2.5 w-2.5 rounded-full bg-warning ring-2 ring-card" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
              {t(meta.labelKey)}
            </span>
            {item.unread && (
              <span className="inline-flex items-center gap-1 rounded-md border border-warning bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-text">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                {t('TEXT_STATUS_UNREAD')}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
              <Clock size={18} strokeWidth={2} aria-hidden="true" />
              {formatTrainerNotificationTime(item.time, locale)}
            </span>
          </div>

          <p className={`text-sm leading-snug break-words ${item.unread ? 'text-text-primary font-semibold' : 'text-text-secondary font-normal'}`}>
            {displayValue(item.text)}
          </p>

          {safeActionUrl && (
            <Link
              href={safeActionUrl}
              className="mt-2 min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-md"
            >
              <span>{t('TEXT_VIEW_DETAILS')}</span>
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end shrink-0">
        {item.unread ? (
          <button
            type="button"
            onClick={() => onMarkAsRead(item.id)}
            disabled={pendingNotificationId != null}
            aria-busy={isRowPending}
            aria-label={t('TEXT_MARK_NOTIFICATION_AS_READ')}
            title={t('TEXT_MARK_AS_READ')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 disabled:opacity-60 cursor-pointer"
            data-testid={`trainer_notifications-notifications_list-mark_notification_as_read_${item.id}`}
          >
            {isRowPending ? (
              <>
                <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" strokeWidth={2} aria-hidden="true" />
                <span className="hidden motion-reduce:inline">{t('TEXT_ACTION_LOADING')}</span>
              </>
            ) : (
              <Check size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t('TEXT_MARK_AS_READ')}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-input text-xs font-medium text-text-secondary">
            <CheckCheck size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
            {t('TEXT_STATUS_READ')}
          </span>
        )}
      </div>
    </div>
  );
}

function VirtualizedNotificationsList({
  notifications,
  locale,
  pendingNotificationId,
  onMarkAsRead,
}: {
  notifications: TrainerNotificationsTrainerNotificationItem[];
  locale: string;
  pendingNotificationId?: string | null;
  onMarkAsRead: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: notifications.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT_PX,
    overscan: 6,
  });

  return (
    <div ref={containerRef} className="max-h-screen overflow-y-auto" data-testid="trainer_notifications-virtualized-list">
      <ul role="list" className="relative w-full" style={{ height: `${virtualizer.getTotalSize()}px` }}>
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const item = notifications[virtualRow.index];
          if (!item) return null;
          return (
            <li
              key={item.id}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 start-0 w-full border-b border-border"
              style={{ transform: `translateY(${virtualRow.start}px)` }}
            >
              <NotificationRow
                item={item}
                locale={locale}
                pendingNotificationId={pendingNotificationId}
                onMarkAsRead={onMarkAsRead}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** @description Renders notifications with semantic status styling, locale-aware timestamps, and accessible mark-read actions. */
export default function TrainerNotificationsList({
  notifications,
  onMarkAsRead,
  pendingNotificationId,
  hasActiveFilters = false,
  onClearFilters,
}: TrainerNotificationsListProps) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const locale = useLocale();

  if (notifications.length === 0) {
    if (hasActiveFilters) {
      return (
        <div
          data-testid="trainer_notifications-filtered-empty-state"
          className="flex flex-col items-center justify-center py-12 px-4 text-center"
        >
          <div className="w-12 h-12 rounded-2xl border border-border bg-input flex items-center justify-center mb-3 text-text-secondary">
            <SearchX size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h2 className="text-sm font-semibold text-text-primary mb-1">{t('TEXT_NO_MATCHING_TITLE')}</h2>
          <p className="text-sm text-text-secondary max-w-sm">{t('TEXT_NO_MATCHING_DESCRIPTION')}</p>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              data-testid="trainer_notifications-empty-clear-filters"
              className="mt-4 min-h-11 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl border border-border bg-input hover:bg-surface-hover text-sm font-semibold text-text-primary motion-safe:transition-colors motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('TEXT_CLEAR_FILTERS')}</span>
            </button>
          )}
        </div>
      );
    }
    return <TrainerNotificationsEmptyState />;
  }

  if (notifications.length > VIRTUALIZATION_THRESHOLD) {
    return (
      <VirtualizedNotificationsList
        notifications={notifications}
        locale={locale}
        pendingNotificationId={pendingNotificationId}
        onMarkAsRead={onMarkAsRead}
      />
    );
  }

  return (
    <ul role="list" className="divide-y divide-border">
      {notifications.map((item) => (
        <li key={item.id}>
          <NotificationRow
            item={item}
            locale={locale}
            pendingNotificationId={pendingNotificationId}
            onMarkAsRead={onMarkAsRead}
          />
        </li>
      ))}
    </ul>
  );
}
