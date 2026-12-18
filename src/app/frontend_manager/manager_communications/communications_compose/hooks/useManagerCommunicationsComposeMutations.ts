// DATA FLOW: User send intent → idempotent campaign-send mutation → local query invalidation and feedback.
'use client';
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.query_keys';
import type { CommFormValues } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

/**
 * @description Sends a communications campaign through the feature API with UUIDv4 idempotency-key lifecycle and authoritative reconciliation.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, ManagerCommunicationsCampaignsQueryKeys, and toast helpers.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so failed submissions surface errors without false success feedback.
 */
export function useManagerCommunicationsCampaignsMutations() {
  const queryClient = useQueryClient();
  const intentRef = useRef<{ signature: string; key: string } | null>(null);

  const mutation = useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: CommFormValues & { recipientCount: number; segmentLabel: string };
      idempotencyKey: string;
    }) => {
      const response = await ManagerCommunicationsCampaignsApi.sendCampaign(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    onSuccess: (response, variables) => {
      if (intentRef.current?.key === variables.idempotencyKey) intentRef.current = null;
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-communications-campaign-success');
      void queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.all });
    },
    onError: (error: unknown) => ManagerInfrastructureShowErrorToast(error, 'manager-communications-campaign-error'),
  });

  const sendCampaign = async (
    payload: CommFormValues & { recipientCount: number; segmentLabel: string },
  ): Promise<boolean> => {
    const signature = JSON.stringify(payload);
    const key = intentRef.current?.signature === signature ? intentRef.current.key : ManagerInfrastructureIdempotency();
    intentRef.current = { signature, key };
    try {
      await mutation.mutateAsync({ payload, idempotencyKey: key });
      return true;
    } catch {
      return false;
    }
  };

  return { sendMutation: mutation, sendCampaign };
}
