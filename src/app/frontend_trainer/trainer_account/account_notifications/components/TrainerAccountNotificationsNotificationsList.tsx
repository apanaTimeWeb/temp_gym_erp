"use client";
// RESPONSIBILITY: Renders the notification list with keyboard/touch-accessible per-item mark-as-read actions.
// DATA FLOW: TrainerNotificationsMain → TrainerNotificationsList → TrainerNotificationsEmptyState
// ROLE BOUNDARY: Deleting notifications is FORBIDDEN for trainer role. See notifications_forbidden.md.
import Link from 'next/link';
import { BellRing, CalendarCheck, Check, CheckCheck, ChevronRight, Clock, Dumbbell, Loader2, SearchX, Users } from 'lucide-react';

import { useTranslations } from 'next-intl';

import TrainerNotificationsEmptyState from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsEmptyState';

import type { TrainerNotificationsListProps } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsListProps';
import type { TrainerNotificationsTrainerNotificationType } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const TYPE_META: Record<
  TrainerNotificationsTrainerNotificationType,
  {
    label: string;
    icon: typeof Users;
    iconBoxClass: string;
    badgeClass: string;
  }
> = {
  MEMBER: {
    label: 'Member',
    icon: Users,
    iconBoxClass: 'border-sky-500/30 bg-sky-500/15 text-sky-600 dark:text-sky-300',
    badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-300',
  },
  WORKOUT: {
    label: 'Workout',
    icon: Dumbbell,
    iconBoxClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  },
  ATTENDANCE: {
    label: 'Attendance',
    icon: CalendarCheck,
    iconBoxClass: 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  },
  SYSTEM: {
    label: 'System',
    icon: BellRing,
    iconBoxClass: 'border-violet-500/30 bg-violet-500/15 text-violet-600 dark:text-violet-300',
    badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300',
  },
};

/**
 * @description Renders the notification list with keyboard/touch-accessible per-item mark-as-read actions.
 * @dependencies TrainerNotificationsMain → TrainerNotificationsList → TrainerNotificationsEmptyState
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
export default function TrainerNotificationsList({
  notifications,
  onMarkAsRead,
  pendingNotificationId,
  hasActiveFilters = false,
  onClearFilters,
}: TrainerNotificationsListProps) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');

  if (notifications.length === 0) {
    if (hasActiveFilters) {
      return (
        <div
          data-testid="trainer_notifications-filtered-empty-state"
          className="flex flex-col items-center justify-center py-12 px-4 text-center"
        >
          <div className="w-12 h-12 rounded-2xl border border-border bg-input flex items-center justify-center mb-3 text-secondary">
            <SearchX size={20} strokeWidth={2} aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-text-primary mb-1">No matching notifications</h3>
          <p className="text-sm text-secondary max-w-sm">
            No alerts match your current search or category filters.
          </p>
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-4 h-11 min-h-11 px-4 rounded-xl border border-border bg-input hover:bg-surface-hover text-sm font-semibold text-text-primary transition-colors cursor-pointer"
            >
              Clear filters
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
            className={`group border-s-4 px-4 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 motion-safe:transition-colors ${
              n.unread
                ? 'border-s-amber-500 bg-amber-500/[0.04] hover:bg-amber-500/[0.08]'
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
                  <span className="absolute -top-1 -end-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-card" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                  {n.unread && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                      Unread
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs text-secondary">
                    <Clock size={12} aria-hidden="true" />
                    {n.time}
                  </span>
                </div>

                <p className={`text-sm sm:text-[15px] leading-snug ${n.unread ? 'text-text-primary font-semibold' : 'text-secondary font-normal'}`}>
                  {n.text}
                </p>

                {n.actionUrl && (
                  <Link
                    href={n.actionUrl}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    View details
                    <ChevronRight size={13} aria-hidden="true" />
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
                  aria-label={t("TEXT_MARK_NOTIFICATION_AS_READ")}
                  title={t("TEXT_MARK_AS_READ")}
                  className="h-11 min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/22 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 disabled:opacity-60 cursor-pointer"
                  data-testid={`trainer_notifications-notifications_list-mark_notification_as_read_${n.id}`}
                >
                  {pendingNotificationId === n.id ? (
                    <Loader2 size={16} className="motion-safe:animate-spin" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{t("TEXT_MARK_AS_READ")}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-input/60 text-xs font-medium text-secondary">
                  <CheckCheck size={14} className="text-emerald-500" aria-hidden="true" />
                  Read
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
