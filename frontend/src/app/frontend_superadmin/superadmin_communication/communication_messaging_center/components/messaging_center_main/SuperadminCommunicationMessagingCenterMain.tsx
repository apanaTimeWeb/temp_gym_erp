// RESPONSIBILITY: Messaging only: legacy ?tab=notifications redirects to its isolated sibling.
"use client";
import { useEffect } from 'react';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';

import { SuperadminCommunicationMessagingCenterComposeModal } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_modals/SuperadminCommunicationMessagingCenterComposeModal';
import { SuperadminCommunicationMessagingCenterSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_states_and_feedback/SuperadminCommunicationMessagingCenterSectionErrorBoundary';
import { SuperadminCommunicationMessagingCenterMessagesTab } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterMessagesTab';
import { SuperadminCommunicationMessagingCenterPublicLeadsPanel } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterPublicLeadsPanel';
import { SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_ROUTES } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/config/superadmin_communication_messaging_center.url_config';
import { useSuperadminCommunicationMessagingCenterMainViewModel } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterMainViewModel';

const NOTIFICATIONS_ROUTE = SUPERADMIN_COMMUNICATION_MESSAGING_CENTER_ROUTES.DESTINATION_1;

export default function SuperadminCommunicationMessagingCenterMain() {
  const t = useTranslations('superadmin_communication_messaging');
  const messaging = useSuperadminCommunicationMessagingCenterMainViewModel();
  const params = useSearchParams();
  const router = useRouter();
  const redirect = params.get('tab') === 'notifications';
  useEffect(() => {
    if (redirect) router.replace(NOTIFICATIONS_ROUTE);
  }, [redirect, router]);

  if (redirect) {
    return (
      <div role="status" aria-busy="true" className="min-h-32 rounded-2xl border border-border bg-card p-6 motion-safe:animate-pulse">
        {t('ui.loading_notifications')}
      </div>
    );
  }

  const renderMessagesSection = () => {
    if (messaging.messagesIsPending) {
      return (
        <div role="status" aria-busy="true" className="rounded-2xl border border-border bg-skeleton-base p-8 text-text-secondary motion-safe:animate-pulse">
          {t('ui.loading_messages_8a71e75')}
        </div>
      );
    }
    if (messaging.messagesIsError) {
      return (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
          <p>{t('ui.messaging_could_not_be_loaded_6e1b20a')}</p>
          <button
            type="button"
            onClick={() => void messaging.refetchMessages()}
            className="mt-4 min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.retry_88c6aec')}
          </button>
        </div>
      );
    }
    return (
      <SuperadminCommunicationMessagingCenterMessagesTab
        search={messaging.search}
        setSearch={messaging.setSearch}
        channelFilter={messaging.channelFilter}
        setChannelFilter={messaging.setChannelFilter}
        setRange={messaging.setRange}
        messages={messaging.messages}
        currentPage={messaging.currentPage}
        totalPages={messaging.totalPages}
        totalItems={messaging.totalItems}
        onPageChange={messaging.setPage}
        isFetching={messaging.isFetchingMessages}
      />
    );
  };

  return (
    <section className="min-w-0 space-y-5" data-testid="superadmin_communication_messaging-superadmin-messaging-main-page-ready">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">{t('ui.tenant_messaging_f8491d5')}</h1>
          <p className="mt-1 text-sm text-text-secondary break-words">{t('ui.direct_tenant_owner_admin_manager_email_or_sms_a_9edccc0')}</p>
        </div>
        <button
          type="button"
          onClick={messaging.openCompose}
          disabled={messaging.tenantsIsPending}
          data-testid="superadmin_communication_messaging-superadmin-messaging-main-superadmin_communication_messaging-main-compose"
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60 shrink-0 cursor-pointer"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.compose_message_2025ce6')}</span>
        </button>
      </header>
      {messaging.tenantsIsError && (
        <p className="rounded-xl border border-warning bg-warning-bg p-4 text-warning-text" role="status">
          {t('ui.tenants_could_not_be_loaded')}{' '}
          <button
            type="button"
            className="min-h-11 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            onClick={() => void messaging.refetchTenants()}
          >
            {t('ui.retry_88c6aec')}
          </button>
        </p>
      )}
      <SuperadminCommunicationMessagingCenterSectionErrorBoundary onRetry={() => void messaging.refetchMessages()}>
        {renderMessagesSection()}
      </SuperadminCommunicationMessagingCenterSectionErrorBoundary>
      <SuperadminCommunicationMessagingCenterSectionErrorBoundary onRetry={() => void messaging.refetchMessages()}>
        <SuperadminCommunicationMessagingCenterPublicLeadsPanel />
      </SuperadminCommunicationMessagingCenterSectionErrorBoundary>
      {messaging.composeOpen && (
        <SuperadminCommunicationMessagingCenterComposeModal
          tenants={messaging.tenants}
          isSubmitting={messaging.isSending}
          onClose={messaging.closeCompose}
          onSend={messaging.handleSend}
        />
      )}
    </section>
  );
}
