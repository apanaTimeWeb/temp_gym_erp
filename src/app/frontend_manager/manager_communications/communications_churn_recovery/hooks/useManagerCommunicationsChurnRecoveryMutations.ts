// DATA FLOW: Win-back intent → idempotent API mutation → cache invalidation and toast feedback.
'use client';
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.query_keys';
import type { CommChannel, WinBackTemplateTier } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

/**
 * @description Coordinates win-back outreach mutations with per-intent idempotency keys and cache reconciliation.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, ManagerInfrastructureDomainError, and toast feedback helpers.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so failure never closes the composer or shows success feedback.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryMutations(closeComposer: () => void) {
  const qc = useQueryClient();
  const winBackIntentRef = useRef<{ signature: string; key: string } | null>(null);

  const winBackMutation = useMutation({
    mutationFn: async (payload: {
      memberId: string;
      memberName: string;
      phone: string;
      email: string;
      channel: CommChannel;
      templateTier: WinBackTemplateTier;
      message: string;
      subject: string;
      idempotencyKey: string;
    }) => {
      const { idempotencyKey, ...rest } = payload;
      const response = await ManagerCommunicationsCampaignsApi.sendWinBackMessage(rest, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    onSuccess: (res, variables) => {
      if (winBackIntentRef.current?.key === variables.idempotencyKey) winBackIntentRef.current = null;
      ManagerInfrastructureShowSuccessToast(res.message, 'manager-churn-winback-success');
      closeComposer();
      void qc.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.all });
    },
    onError: (err) => ManagerInfrastructureShowErrorToast(err, 'manager-communications-churn-error'),
  });

  const sendWinBackMessage = (payload: Omit<Parameters<typeof ManagerCommunicationsCampaignsApi.sendWinBackMessage>[0], 'idempotencyKey'>) => {
    const signature = JSON.stringify(payload);
    const current = winBackIntentRef.current;
    const key = current?.signature === signature ? current.key : ManagerInfrastructureIdempotency();
    winBackIntentRef.current = { signature, key };
    winBackMutation.mutate({ ...payload, idempotencyKey: key });
  };

  return { winBackMutation, sendWinBackMessage };
}
