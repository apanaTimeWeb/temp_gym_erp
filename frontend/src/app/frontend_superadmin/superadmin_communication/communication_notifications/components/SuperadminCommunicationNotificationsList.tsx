// RESPONSIBILITY: Renders/orchestrates SuperadminCommunicationNotificationsList within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { AlertTriangle, Check, Info } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { SuperadminCommunicationNotificationsEmptyState } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsEmptyState';
import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_TYPE_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/constants/superadmin_communication_notifications.constants';
import {
  formatDateTime,
  superadminMessagingDisplayValue,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/utils/SuperadminCommunicationNotificationsFormatters';

import type { NotificationType } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/types/superadmin_communication_notifications.types';
import type { SuperadminCommunicationMessagingNotificationsTabProps } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/types/superadmin_communication_notifications_list.types';

function renderNotificationIcon(type: NotificationType) {
  if (type === SUPERADMIN_COMMUNICATION_NOTIFICATIONS_TYPE_CODES.INFO) {
    return <Info size={18} strokeWidth={2} className="shrink-0 text-info-text" aria-hidden="true" />;
  }
  const colorClass =
    type === SUPERADMIN_COMMUNICATION_NOTIFICATIONS_TYPE_CODES.WARNING
      ? 'text-warning-text'
      : 'text-danger-text';
  return <AlertTriangle size={18} strokeWidth={2} className={`shrink-0 ${colorClass}`} aria-hidden="true" />;
}

/**
 * @description Renders notification state and delegates read mutations to the Superadmin Notifications hook.
 * @dependencies Consumes feature-local state/data through its declared props and hooks; it does not own unrelated business state.
 * @edge-case Must preserve the owning feature's loading, empty, error, disabled, keyboard, and repeated-action behavior where applicable.
 */
export function SuperadminCommunicationNotificationsList({
  notifications,
  handleMarkRead,
  isMarkingRead,
}: SuperadminCommunicationMessagingNotificationsTabProps) {
  const t = useTranslations('superadmin_communication_notifications');
  const locale = useLocale();

  if (notifications.length === 0) {
    return <SuperadminCommunicationNotificationsEmptyState />;
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification, index) => (
        <div
          key={notification.id}
          className={`flex items-start gap-3 rounded-xl border border-border bg-card p-4 motion-safe:transition-colors ${notification.read ? 'opacity-60' : 'shadow-card'}`}
        >
          <div className="mt-0.5 shrink-0">{renderNotificationIcon(notification.type)}</div>
          <div className="min-w-0 flex-1 break-words">
            <div className="flex flex-wrap items-center gap-2">
              <p className={`text-sm font-semibold ${notification.read ? 'text-text-secondary' : 'text-text-primary'}`}>
                {superadminMessagingDisplayValue(notification.title)}
              </p>
              {!notification.read && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-subtle px-2 py-0.5 text-xs font-medium text-primary-text">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span>{t('ui.unread_6df89c2')}</span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-text-secondary">{superadminMessagingDisplayValue(notification.body)}</p>
            <p className="mt-1 text-xs text-text-secondary tabular-nums">
              {formatDateTime(notification.createdAt, locale)}
            </p>
          </div>
          {!notification.read && (
            <button
              type="button"
              onClick={() => {
                void handleMarkRead(notification.id);
              }}
              disabled={isMarkingRead}
              aria-label={t('ui.a11y_mark_notification_read', { title: notification.title })}
              title={t('ui.mark_as_read_28a5dba')}
              className="min-w-11 min-h-11 inline-flex items-center justify-center shrink-0 rounded-lg p-1.5 text-text-secondary motion-safe:transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 motion-safe:active:scale-95 cursor-pointer"
              data-testid={`superadmin_communication_messaging-messaging-messaging-notifications-tab-control-${index}`}
            >
              <Check size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
