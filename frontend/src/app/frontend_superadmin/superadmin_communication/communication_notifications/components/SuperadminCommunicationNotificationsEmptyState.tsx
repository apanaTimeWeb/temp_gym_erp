// RESPONSIBILITY: Renders the localized empty state for Superadmin Communication Notifications.
'use client';

import { Bell } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminCommunicationNotificationsEmptyState() {
  const t = useTranslations('superadmin_communication_notifications');

  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-16 text-center shadow-card"
      data-testid="communication_notifications-empty-state"
    >
      <Bell size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary" />
      <p className="text-sm text-text-secondary">{t('ui.no_notifications_acc1043')}</p>
    </div>
  );
}
