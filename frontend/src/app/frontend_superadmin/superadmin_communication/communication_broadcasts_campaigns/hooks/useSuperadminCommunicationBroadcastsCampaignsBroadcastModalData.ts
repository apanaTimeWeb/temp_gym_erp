'use client';
// DATA FLOW: SuperadminCommunicationBroadcastsBroadcastModal -> scoped TanStack Query -> Broadcasts API.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { broadcastsApi } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api';
import { SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.query_keys';
import { sanitizeSuperadminCommunicationBroadcastsMessage } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

import type { SuperadminCommunicationBroadcastsTenant } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';

/**
 * Owns actor/tenant-scoped server-state reads required by the Broadcast create/edit modal.
 */
export function useSuperadminCommunicationBroadcastsCampaignsBroadcastModalData(
  enabled: boolean,
  shouldLoadRecipientCount: boolean,
) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );

  const tenantsQuery = useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedModalTenants(scope),
    queryFn: async () => {
      const response = await broadcastsApi.fetchTenants();
      if (!response.success) {
        throw new Error(
          sanitizeSuperadminCommunicationBroadcastsMessage(
            response.message,
            response.statusCode,
            t('ui.tenants_load_failed'),
          ),
        );
      }
      return response;
    },
    enabled,
  });

  const recipientCountQuery = useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedModalRecipientCount(scope),
    queryFn: async () => {
      const response = await broadcastsApi.fetchRecipientCount();
      if (!response.success) {
        throw new Error(
          sanitizeSuperadminCommunicationBroadcastsMessage(
            response.message,
            response.statusCode,
            t('ui.recipient_count_failed'),
          ),
        );
      }
      return response;
    },
    enabled: enabled && shouldLoadRecipientCount,
  });

  return {
    gyms: (tenantsQuery.data?.data as SuperadminCommunicationBroadcastsTenant[] | undefined) ?? [],
    isPendingGyms: tenantsQuery.isPending,
    gymsError: tenantsQuery.error,
    retryGyms: tenantsQuery.refetch,
    recipientCount: recipientCountQuery.data?.data?.count,
    recipientCountError: recipientCountQuery.error,
    retryRecipientCount: recipientCountQuery.refetch,
    isRecipientCountLoading: recipientCountQuery.isPending,
  };
}
