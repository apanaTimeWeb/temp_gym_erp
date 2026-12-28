'use client';

import { useState } from 'react';

import { useTranslations } from 'next-intl';

import { toast } from '@/lib/toast';

import { useSuperadminCommunicationMessagingCenter } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenter';
import { useSuperadminCommunicationMessagingCenterCompose } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/hooks/useSuperadminCommunicationMessagingCenterCompose';
import { sanitizeSuperadminCommunicationMessagingMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/utils/SuperadminCommunicationMessagingCenterFormApiErrors';

import type { SuperadminCommunicationMessagingComposeValues } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/types/superadmin_communication_messaging_center_compose.types';

/**
 * @description Coordinates the Messaging Center main view model, compose re-entry guards, and sanitized feedback toasts.
 */
export function useSuperadminCommunicationMessagingCenterMainViewModel() {
  const t = useTranslations('superadmin_communication_messaging');
  const messaging = useSuperadminCommunicationMessagingCenter();
  const [composeOpen, setComposeOpen] = useState(false);
  const resolveComposePayload = useSuperadminCommunicationMessagingCenterCompose(messaging.tenants);

  const handleSend = async (values: SuperadminCommunicationMessagingComposeValues): Promise<void> => {
    if (messaging.isSending) return;
    const payload = resolveComposePayload(values);
    if (!payload) {
      toast.error(t('ui.selected_tenant_unavailable'), { id: 'superadmin-message-tenant-unavailable' });
      return;
    }
    try {
      const response = await messaging.sendMessage(payload);
      if (!response.success || !response.data) {
        const safeError = sanitizeSuperadminCommunicationMessagingMessage(
          response.message,
          response.statusCode,
          t('ui.action_failed_retry'),
        );
        toast.error(safeError, { id: 'superadmin-message-send-error' });
        return;
      }
      toast.success(response.message?.trim() || t('ui.action_succeeded'), {
        id: 'superadmin-message-send-success',
      });
      setComposeOpen(false);
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: 'superadmin-message-send-error' });
    }
  };
  const openCompose = () => {
    if (messaging.tenantsIsError) {
      toast.error(t('ui.tenants_could_not_be_loaded'), { id: 'superadmin-message-tenants-error' });
      void messaging.refetchTenants();
      return;
    }
    setComposeOpen(true);
  };
  return {
    ...messaging,
    composeOpen,
    openCompose,
    closeCompose: () => setComposeOpen(false),
    handleSend,
  };
}
