"use client";
// RESPONSIBILITY: Renders interactive notification category summary cards that filter the feed by notification type.
import { BellRing, CalendarCheck, Dumbbell, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { formatTrainerNotificationNumber } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDateFormatters';

import type { TrainerNotificationsCategoryFilter } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsLogic';
import type { TrainerNotificationsTrainerNotificationType } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

const CATEGORY_CARDS: readonly {
  type: TrainerNotificationsTrainerNotificationType;
  labelKey: string;
  icon: typeof Users;
  accentClass: string;
  activeRingClass: string;
}[] = [
  {
    type: 'MEMBER',
    labelKey: 'TEXT_CATEGORY_MEMBER',
    icon: Users,
    accentClass: 'border-info bg-info-bg text-info-text',
    activeRingClass: 'border-info ring-2 ring-info',
  },
  {
    type: 'WORKOUT',
    labelKey: 'TEXT_CATEGORY_WORKOUT',
    icon: Dumbbell,
    accentClass: 'border-success bg-success-bg text-success-text',
    activeRingClass: 'border-success ring-2 ring-success',
  },
  {
    type: 'ATTENDANCE',
    labelKey: 'TEXT_CATEGORY_ATTENDANCE',
    icon: CalendarCheck,
    accentClass: 'border-warning bg-warning-bg text-warning-text',
    activeRingClass: 'border-warning ring-2 ring-warning',
  },
  {
    type: 'SYSTEM',
    labelKey: 'TEXT_CATEGORY_SYSTEM',
    icon: BellRing,
    accentClass: 'border-border bg-purple-bg text-purple-text',
    activeRingClass: 'border-border-focus ring-2 ring-focus-ring',
  },
];

export interface TrainerAccountNotificationsCategorySummaryProps {
  categoryCounts: Record<TrainerNotificationsTrainerNotificationType, { total: number; unread: number }>;
  typeFilter: TrainerNotificationsCategoryFilter;
  onToggleTypeFilter: (type: TrainerNotificationsTrainerNotificationType) => void;
}

/** @description Interactive notification KPI cards aligned with semantic Design System status tokens. */
export default function TrainerAccountNotificationsCategorySummary({
  categoryCounts,
  typeFilter,
  onToggleTypeFilter,
}: TrainerAccountNotificationsCategorySummaryProps) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const locale = useLocale();

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      aria-label={t('TEXT_CATEGORY_BREAKDOWN_ARIA')}
    >
      {CATEGORY_CARDS.map((card) => {
        const Icon = card.icon;
        const stats = categoryCounts[card.type];
        const isSelected = typeFilter === card.type;

        return (
          <button
            key={card.type}
            type="button"
            onClick={() => onToggleTypeFilter(card.type)}
            aria-pressed={isSelected}
            data-testid={`trainer_notifications-category-card-${card.type.toLowerCase()}`}
            className={`min-h-11 text-start rounded-2xl border bg-card p-4 shadow-card cursor-pointer hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              isSelected ? card.activeRingClass : 'border-border'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accentClass}`}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              {stats.unread > 0 ? (
                <span className="rounded-full border border-warning bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
                  {t('TEXT_BADGE_NEW_COUNT', { count: stats.unread })}
                </span>
              ) : (
                <span className="text-xs font-medium text-text-secondary">{t('TEXT_BADGE_CLEAR')}</span>
              )}
            </div>
            <p className="text-xs font-medium text-text-secondary">{t(card.labelKey)}</p>
            <p className="text-kpi font-bold text-text-primary mt-0.5 tabular-nums">
              {formatTrainerNotificationNumber(stats.total, locale)}
            </p>
          </button>
        );
      })}
    </div>
  );
}
