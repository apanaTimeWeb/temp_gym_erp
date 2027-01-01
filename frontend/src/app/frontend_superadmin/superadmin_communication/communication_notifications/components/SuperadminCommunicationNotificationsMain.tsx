// RESPONSIBILITY: Notifications are a deep-linkable workflow with local query/mutation state.
'use client';

import { CheckCheck, Loader2, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import { SuperadminCommunicationNotificationsList } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsList';
import { SuperadminCommunicationNotificationsSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsSectionErrorBoundary';
import { useSuperadminCommunicationNotifications } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotifications';

export default function SuperadminCommunicationNotificationsMain() {
  const t = useTranslations('superadmin_communication_notifications');
  const data = useSuperadminCommunicationNotifications();

  const handleMarkRead = async (id: string) => {
    if (data.isMarkingRead) return;
    try {
      const result = await data.markRead(id);
      if (result === null) return;
      toast.success(t('ui.notification_marked_read'), { id: `notification-read-${id}` });
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: `notification-read-failed-${id}` });
    }
  };

  const handleMarkAllRead = async () => {
    if (data.isMarkingAllRead) return;
    try {
      const result = await data.markAllRead();
      if (result === null) return;
      toast.success(t('ui.notifications_marked_read'), { id: 'notifications-read-all' });
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: 'notifications-read-all-failed' });
    }
  };

  const renderContent = () => {
    if (data.isPending) {
      return (
        <div
          role="status"
          aria-busy="true"
          className="min-h-32 rounded-2xl border border-border bg-skeleton-base p-6 text-sm text-text-secondary motion-safe:animate-pulse"
        >
          {t('ui.loading_notifications')}
        </div>
      );
    }
    if (data.isError) {
      return (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
          <p>{t('ui.notifications_could_not_be_loaded')}</p>
          <button
            type="button"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            onClick={() => void data.refetch()}
          >
            <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ui.retry_88c6aec')}</span>
          </button>
        </div>
      );
    }
    return (
      <SuperadminCommunicationNotificationsList
        notifications={data.notifications}
        handleMarkRead={handleMarkRead}
        isMarkingRead={data.isMarkingRead}
      />
    );
  };

  return (
    <section className="min-w-0 space-y-5" data-testid="superadmin-communication-notifications-page">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">{t('ui.notifications')}</h1>
          <p className="mt-1 text-sm text-text-secondary break-words">{t('ui.notifications_subtitle')}</p>
        </div>
        {data.unreadCount > 0 && (
          <button
            type="button"
            onClick={() => { void handleMarkAllRead(); }}
            disabled={data.isMarkingAllRead}
            aria-busy={data.isMarkingAllRead}
            className="min-h-11 min-w-36 inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 cursor-pointer"
          >
            {data.isMarkingAllRead ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck size={18} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{data.isMarkingAllRead ? t('ui.marking') : t('ui.mark_all_read_fcd6b91')}</span>
          </button>
        )}
      </header>
      <SuperadminCommunicationNotificationsSectionErrorBoundary onRetry={() => void data.refetch()}>
        {renderContent()}
      </SuperadminCommunicationNotificationsSectionErrorBoundary>
    </section>
  );
}
