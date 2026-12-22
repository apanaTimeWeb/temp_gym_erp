// DATA FLOW: Automation editor intent → idempotent PATCH with UUIDv4 → scoped cache invalidation and deduplicated toast feedback.
'use client';
import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.query_keys';
import { useAutomationsTenantScope } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsQueries';
import type { AutomationsQueryTenantScope } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.query_keys';
import { ManagerCommunicationsAutomationsDomainError } from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.domain_error';
import {
  showManagerCommunicationsAutomationsErrorToast,
  showManagerCommunicationsAutomationsSuccessToast,
} from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.error_toast';
import { createManagerCommunicationsAutomationsIdempotencyKey } from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.idempotency';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

export function useManagerCommunicationsCampaignsMutations(providedScope?: AutomationsQueryTenantScope) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const queryClient = useQueryClient();
  const resolvedScope = useAutomationsTenantScope();
  const scope = providedScope ?? resolvedScope;
  const intentById = useRef(new Map<string, { signature: string; key: string }>());
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async ({ id, payload, idempotencyKey }: { id: string; payload: Partial<CommAutomation>; idempotencyKey: string }) => {
      const response = await ManagerCommunicationsCampaignsApi.updateAutomation(id, payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerCommunicationsAutomationsDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    onMutate: (variables) => setUpdatingId(variables.id),
    onSuccess: (response, variables) => {
      if (intentById.current.get(variables.id)?.key === variables.idempotencyKey) {
        intentById.current.delete(variables.id);
      }
      void queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.scopedAll(scope) });
      showManagerCommunicationsAutomationsSuccessToast(
        response.message,
        `manager-communications-automation-success-${variables.id}`,
      );
    },
    onError: (error: unknown, variables) => {
      showManagerCommunicationsAutomationsErrorToast(
        error,
        `manager-communications-automation-error-${variables.id}`,
        t('TEXT_GENERIC_ERROR'),
      );
    },
    onSettled: () => setUpdatingId(null),
  });

  const updateAutomation = async (id: string, payload: Partial<CommAutomation>): Promise<boolean> => {
    const signature = JSON.stringify(payload);
    const current = intentById.current.get(id);
    const idempotencyKey =
      current?.signature === signature
        ? current.key
        : createManagerCommunicationsAutomationsIdempotencyKey();
    intentById.current.set(id, { signature, key: idempotencyKey });
    try {
      await mutation.mutateAsync({ id, payload, idempotencyKey });
      return true;
    } catch {
      return false;
    }
  };

  return { automationMutation: mutation, updateAutomation, updatingId };
}
