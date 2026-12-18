// DATA FLOW: Automation editor intent → idempotent automation update → cache invalidation and feedback.
'use client';
import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.query_keys';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

export function useManagerCommunicationsCampaignsMutations() {
  const queryClient = useQueryClient();
  const intentById = useRef(new Map<string, { signature: string; key: string }>());

  const mutation = useMutation({
    mutationFn: async ({ id, payload, idempotencyKey }: { id: string; payload: Partial<CommAutomation>; idempotencyKey: string }) => {
      const response = await ManagerCommunicationsCampaignsApi.updateAutomation(id, payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    onSuccess: (response, variables) => {
      if (intentById.current.get(variables.id)?.key === variables.idempotencyKey) {
        intentById.current.delete(variables.id);
      }
      void queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.all });
      ManagerInfrastructureShowSuccessToast(response.message, `manager-communications-automation-success-${variables.id}`);
    },
    onError: (error: unknown, variables) => {
      ManagerInfrastructureShowErrorToast(error, `manager-communications-automation-error-${variables.id}`);
    },
  });

  const updateAutomation = async (id: string, payload: Partial<CommAutomation>): Promise<boolean> => {
    const signature = JSON.stringify(payload);
    const current = intentById.current.get(id);
    const idempotencyKey = current?.signature === signature ? current.key : ManagerInfrastructureIdempotency();
    intentById.current.set(id, { signature, key: idempotencyKey });
    try {
      await mutation.mutateAsync({ id, payload, idempotencyKey });
      return true;
    } catch {
      return false;
    }
  };

  return { automationMutation: mutation, updateAutomation };
}
