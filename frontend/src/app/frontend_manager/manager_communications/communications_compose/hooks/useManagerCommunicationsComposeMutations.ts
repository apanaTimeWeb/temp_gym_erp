// DATA FLOW: User send intent → UUIDv4 idempotent campaign-send mutation → scoped invalidation and localized toast feedback.
'use client';
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type ComposeQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.query_keys';
import { ManagerCommunicationsComposeDomainError } from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.domain_error';
import {
  showManagerCommunicationsComposeErrorToast,
  showManagerCommunicationsComposeSuccessToast,
} from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.error_toast';
import { createComposeIdempotencyKey } from '@/app/frontend_manager/manager_communications/communications_compose/utils/manager_communications_compose.idempotency';
import type { CommFormValues } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

/**
 * @description Sends a communications campaign through the feature API with UUIDv4 idempotency-key lifecycle, double-submit guard, and tenant-scoped invalidation.
 * @dependencies Uses module-local API, query keys, domain error classifier, and sonner toast helpers.
 * @edge-case Reuses the same Idempotency-Key across retries of the same confirmed payload; never leaks raw JS error messages.
 */
export function useManagerCommunicationsCampaignsMutations(scope: ComposeQueryTenantScope = {}) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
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
        throw new ManagerCommunicationsComposeDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    onSuccess: (response, variables) => {
      if (intentRef.current?.key === variables.idempotencyKey) intentRef.current = null;
      showManagerCommunicationsComposeSuccessToast(response.message, 'manager-communications-campaign-success');
      void queryClient.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.scopedAll(scope) });
    },
    onError: (error: unknown) => {
      showManagerCommunicationsComposeErrorToast(
        error,
        'manager-communications-campaign-error',
        t('TEXT_GENERIC_ERROR'),
      );
    },
  });

  const sendCampaign = useCallback(async (
    payload: CommFormValues & { recipientCount: number; segmentLabel: string },
  ): Promise<boolean> => {
    if (mutation.isPending) return false;
    const signature = JSON.stringify(payload);
    const key = intentRef.current?.signature === signature ? intentRef.current.key : createComposeIdempotencyKey();
    intentRef.current = { signature, key };
    try {
      await mutation.mutateAsync({ payload, idempotencyKey: key });
      return true;
    } catch {
      return false;
    }
  }, [mutation]);

  return { sendMutation: mutation, sendCampaign };
}
