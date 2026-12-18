"use client";
// RESPONSIBILITY: Renders search, category select, read-state toggle, and filter reset controls for notifications.
import { RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type {
  TrainerNotificationsCategoryFilter,
  TrainerNotificationsReadFilter,
} from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsLogic';
import { TRAINER_NOTIFICATIONS_TYPE_IDS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsConstants';

const CATEGORY_LABEL_KEYS: Record<string, string> = {
  MEMBER: 'TEXT_CATEGORY_MEMBER',
  WORKOUT: 'TEXT_CATEGORY_WORKOUT',
  ATTENDANCE: 'TEXT_CATEGORY_ATTENDANCE',
  SYSTEM: 'TEXT_CATEGORY_SYSTEM',
};

export interface TrainerAccountNotificationsToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  typeFilter: TrainerNotificationsCategoryFilter;
  onTypeFilterChange: (value: TrainerNotificationsCategoryFilter) => void;
  readFilter: TrainerNotificationsReadFilter;
  onReadFilterChange: (value: TrainerNotificationsReadFilter) => void;
  totalCount: number;
  unreadCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

/** @description Responsive notification toolbar with >= 44px touch targets and localized controls. */
export default function TrainerAccountNotificationsToolbar({
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  readFilter,
  onReadFilterChange,
  totalCount,
  unreadCount,
  hasActiveFilters,
  onClearFilters,
}: TrainerAccountNotificationsToolbarProps) {
  const t = useTranslations('TRAINER_NOTIFICATIONS');

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="relative flex-1 min-w-0 lg:max-w-md">
        <Search
          size={18}
          strokeWidth={2}
          className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          maxLength={120}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('TEXT_SEARCH_PLACEHOLDER')}
          aria-label={t('TEXT_SEARCH_ARIA')}
          data-testid="trainer_notifications-search-input"
          className="min-h-11 w-full rounded-xl border border-border-input bg-input ps-10 pe-11 py-2 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label={t('TEXT_CLEAR_SEARCH_ARIA')}
            data-testid="trainer_notifications-clear-search-button"
            className="min-h-11 min-w-11 inline-flex items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
        <select
          value={typeFilter}
          onChange={(e) => onTypeFilterChange(e.target.value as TrainerNotificationsCategoryFilter)}
          aria-label={t('TEXT_FILTER_CATEGORY_ARIA')}
          data-testid="trainer_notifications-category-select"
          className="min-h-11 rounded-xl border border-border-input bg-input px-3.5 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <option value="ALL">{t('TEXT_FILTER_ALL_CATEGORIES')}</option>
          {TRAINER_NOTIFICATIONS_TYPE_IDS.map((typeId) => (
            <option key={typeId} value={typeId}>
              {t(CATEGORY_LABEL_KEYS[typeId] ?? 'TEXT_CATEGORY_SYSTEM')}
            </option>
          ))}
        </select>

        <div className="flex items-center rounded-xl border border-border-input bg-input p-1 gap-1">
          <button
            type="button"
            onClick={() => onReadFilterChange('all')}
            aria-pressed={readFilter === 'all'}
            data-testid="trainer_notifications-filter-all"
            className={`min-h-11 flex-1 sm:flex-initial px-3.5 rounded-lg text-sm font-semibold cursor-pointer motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              readFilter === 'all' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TEXT_FILTER_ALL_COUNT', { count: totalCount })}
          </button>
          <button
            type="button"
            onClick={() => onReadFilterChange('unread')}
            aria-pressed={readFilter === 'unread'}
            data-testid="trainer_notifications-filter-unread"
            className={`min-h-11 flex-1 sm:flex-initial px-3.5 rounded-lg text-sm font-semibold cursor-pointer motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              readFilter === 'unread' ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TEXT_FILTER_UNREAD_COUNT', { count: unreadCount })}
          </button>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            data-testid="trainer_notifications-toolbar-clear-filters"
            className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-sm font-semibold text-text-primary cursor-pointer motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('TEXT_CLEAR_FILTERS')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
