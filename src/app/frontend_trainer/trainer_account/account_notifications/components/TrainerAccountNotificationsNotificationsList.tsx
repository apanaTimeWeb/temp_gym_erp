"use client";
// RESPONSIBILITY: Renders the notification list with keyboard/touch-accessible per-item mark-as-read actions.
// DATA FLOW: TrainerNotificationsMain -> TrainerNotificationsList -> TrainerNotificationsEmptyState.
// ROLE BOUNDARY: Deleting notifications is FORBIDDEN for trainer role. See notifications_forbidden.md.
import { BellRing, CalendarCheck, Check, CheckCheck, ChevronRight, Clock, Dumbbell, Loader2, RotateCcw, SearchX, Users } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';

import TrainerNotificationsEmptyState from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsEmptyState';
import { formatTrainerNotificationTime } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDateFormatters';
import type { TrainerNotificationsListProps } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsListProps';
import type { TrainerNotificationsTrainerNotificationType } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const TYPE_META: Record<
  TrainerNotificationsTrainerNotificationType,
  { labelKey: string; icon: typeof Users; iconBoxClass: string; badgeClass: string }
> = {
  MEMBER: {
    labelKey: 'TEXT_TAG_MEMBER',
    icon: Users,
    iconBoxClass: 'border-info bg-info-bg text-info-text',
    badgeClass: 'border-info bg-info-bg text-info-text',
  },
  WORKOUT: {
    labelKey: 'TEXT_TAG_WORKOUT',
    icon: Dumbbell,
    iconBoxClass: 'border-success bg-success-bg text-success-text',
    badgeClass: 'border-success bg-success-bg text-success-text',
  },
  ATTENDANCE: {
    labelKey: 'TEXT_TAG_ATTENDANCE',
    icon: CalendarCheck,
    iconBoxClass: 'border-warning bg-warning-bg text-warning-text',
    badgeClass: 'border-warning bg-warning-bg text-warning-text',
  },
  SYSTEM: {
    labelKey: 'TEXT_TAG_SYSTEM',
    icon: BellRing,
    iconBoxClass: 'border-border bg-purple-bg text-purple-text',
    badgeClass: 'border-border bg-purple-bg text-purple-text',
  },
};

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

  return (
    <div className="divide-y divide-border">
      {notifications.map((n) => {
        const meta = n.type ? TYPE_META[n.type] : TYPE_META.SYSTEM;
        const Icon = meta.icon;

        return (
          <div
            key={n.id}
            className={`group border-s-4 px-4 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 motion-safe:transition-colors motion-safe:duration-fast ${
              n.unread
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
                {n.unread && (
                  <span className="absolute -top-1 -end-1 h-2.5 w-2.5 rounded-full bg-warning ring-2 ring-card" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
                    {t(meta.labelKey)}
                  </span>
                  {n.unread && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-warning bg-warning-bg px-2 py-0.5 text-xs font-semibold text-warning-text">
                      <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
                      {t('TEXT_STATUS_UNREAD')}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs text-text-secondary">
                    <Clock size={18} strokeWidth={2} aria-hidden="true" />
                    {formatTrainerNotificationTime(n.time, locale)}
                  </span>
                </div>

                <p className={`text-sm leading-snug ${n.unread ? 'text-text-primary font-semibold' : 'text-text-secondary font-normal'}`}>
                  {n.text}
                </p>

                {n.actionUrl && (
                  <Link
                    href={n.actionUrl}
                    className="mt-2 min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-md"
                  >
                    <span>{t('TEXT_VIEW_DETAILS')}</span>
                    <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end shrink-0">
              {n.unread ? (
                <button
                  type="button"
                  onClick={() => onMarkAsRead(n.id)}
                  disabled={pendingNotificationId != null}
                  aria-busy={pendingNotificationId === n.id}
                  aria-label={t('TEXT_MARK_NOTIFICATION_AS_READ')}
                  title={t('TEXT_MARK_AS_READ')}
                  className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 disabled:opacity-60 cursor-pointer"
                  data-testid={`trainer_notifications-notifications_list-mark_notification_as_read_${n.id}`}
                >
                  {pendingNotificationId === n.id ? (
                    <Loader2 size={18} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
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
      })}
    </div>
  );
}
