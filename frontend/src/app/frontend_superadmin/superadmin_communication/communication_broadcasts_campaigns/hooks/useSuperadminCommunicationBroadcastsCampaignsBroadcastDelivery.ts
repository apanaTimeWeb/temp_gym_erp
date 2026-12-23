'use client';

// DATA FLOW: Queue recipient -> validated delivery mutation -> Broadcasts API -> scoped cache invalidation.
import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { deliverBroadcastToRecipient } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api';
import { SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.query_keys';
import { createSuperadminCommunicationBroadcastsCampaignsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

import type { SuperadminBroadcastDeliveryResult } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns_broadcast_delivery.types';
import type { ApiResponse } from '@/lib/api';

/** Owns recipient delivery mutations for Broadcasts and reconciles scoped query caches. */
export function useSuperadminCommunicationBroadcastsCampaignsBroadcastDelivery() {
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const mutation = useMutation({
    mutationFn: async ({ broadcastId, recipientId, idempotencyKey }: { broadcastId: string; recipientId: string; idempotencyKey: string }) => {
      const response = await deliverBroadcastToRecipient(broadcastId, recipientId, idempotencyKey);
      if (!response.success) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
      if (
        !response.data ||
        (response.data.deliveryStatus !== 'PENDING' && response.data.deliveryStatus !== 'DELIVERED')
      ) {
        throw new Error('Broadcast recipient delivery failed');
      }
      return response;
    },
    onSuccess: async (_response, variables) => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedAll(scope) });
      await queryClient.invalidateQueries({
        queryKey: SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedDetail(scope, variables.broadcastId),
      });
      idempotencyKeysRef.current.delete(`${variables.broadcastId}:${variables.recipientId}`);
    },
  });
  const deliverRecipient = (variables: { broadcastId: string; recipientId: string }) => {
    const intentKey = `${variables.broadcastId}:${variables.recipientId}`;
    const idempotencyKey = idempotencyKeysRef.current.get(intentKey) ?? crypto.randomUUID();
    idempotencyKeysRef.current.set(intentKey, idempotencyKey);
    return mutation.mutateAsync({ ...variables, idempotencyKey }) as Promise<ApiResponse<SuperadminBroadcastDeliveryResult>>;
  };
  return {
    deliverRecipient,
    isDelivering: mutation.isPending,
    deliveryError: mutation.error,
  };
}
