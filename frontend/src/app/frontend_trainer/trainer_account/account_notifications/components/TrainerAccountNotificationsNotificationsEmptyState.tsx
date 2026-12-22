"use client";
// RESPONSIBILITY: Renders the empty state for notifications list.
import { BellOff } from 'lucide-react';
import { useTranslations } from 'next-intl';

/**
 * @description Renders the notifications feature's empty-result state distinctly from transport/filter states.
 * @dependencies Uses TRAINER_NOTIFICATIONS translations and lucide-react icons.
 * @edge-case Keeps no-data UX clear without inventing fake notifications.
 */
export default function TrainerNotificationsEmptyState() {
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  return (
    <div data-testid="trainer_notifications-empty-state" className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-12 h-12 rounded-full bg-surface-highlight flex items-center justify-center mb-4">
        <BellOff className="text-text-secondary" strokeWidth={2} size={18} aria-hidden="true" />
      </div>
      <h2 className="text-sm font-semibold text-text-primary mb-1">{t('TEXT_NO_NOTIFICATIONS')}</h2>
      <p className="text-sm text-text-secondary max-w-sm">
        {t('TEXT_YOU_ARE_ALL_CAUGHT_UP_NEW_ALERTS_AND_MES_4DB50A48')}
      </p>
    </div>
  );
}
