// DATA FLOW: Win-back intent → UUIDv4 idempotent API mutation → scoped cache invalidation and localized toast feedback.
'use client';
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import {
  ManagerCommunicationsCampaignsApi,
  type WinBackMessageRequest,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type ChurnRecoveryQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.query_keys';
import {
  getManagerCommunicationsChurnRecoveryErrorMessage,
  ManagerCommunicationsChurnRecoveryDomainError,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.domain_error';
import {
  showManagerCommunicationsChurnRecoveryErrorToast,
  showManagerCommunicationsChurnRecoverySuccessToast,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.error_toast';
import { createChurnRecoveryIdempotencyKey } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/manager_communications_churn_recovery.idempotency';

export interface WinBackMutationPayload extends WinBackMessageRequest {
  idempotencyKey: string;
}

/**
 * @description Coordinates win-back outreach mutations with per-intent UUIDv4 idempotency keys, double-submit guard, and tenant-scoped cache reconciliation.
 * @dependencies Uses module-local API client, query keys, domain error classifier, and sonner toast helpers.
 * @edge-case Throws domain error on !response.success so failure never closes the composer or clears user input; raw exceptions map to localized fallback.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryMutations(
  closeComposer: () => void,
  scope: ChurnRecoveryQueryTenantScope = {},
) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const qc = useQueryClient();
  const winBackIntentRef = useRef<{ signature: string; key: string } | null>(null);

  const winBackMutation = useMutation({
    mutationFn: async (payload: WinBackMutationPayload) => {
      const { idempotencyKey, ...rest } = payload;
      const response = await ManagerCommunicationsCampaignsApi.sendWinBackMessage(rest, idempotencyKey);
      if (!response.success) {
        throw new ManagerCommunicationsChurnRecoveryDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    onSuccess: (res, variables) => {
      if (winBackIntentRef.current?.key === variables.idempotencyKey) {
        winBackIntentRef.current = null;
      }
      showManagerCommunicationsChurnRecoverySuccessToast(res.message, 'manager-churn-winback-success');
      if (typeof closeComposer === 'function') closeComposer();
      void qc.invalidateQueries({ queryKey: ManagerCommunicationsCampaignsQueryKeys.scopedAll(scope) });
    },
    onError: (err) => {
      showManagerCommunicationsChurnRecoveryErrorToast(
        err,
        'manager-communications-churn-error',
        t('TEXT_GENERIC_ERROR'),
      );
    },
  });

  const sendWinBackMessage = useCallback((payload: WinBackMessageRequest) => {
    if (winBackMutation.isPending) return;
    const signature = JSON.stringify(payload);
    const current = winBackIntentRef.current;
    const key = current?.signature === signature ? current.key : createChurnRecoveryIdempotencyKey();
    winBackIntentRef.current = { signature, key };
    winBackMutation.mutate({ ...payload, idempotencyKey: key });
  }, [winBackMutation]);

  const clearSubmitError = useCallback(() => {
    winBackMutation.reset();
  }, [winBackMutation]);

  const submitError = winBackMutation.isError
    ? getManagerCommunicationsChurnRecoveryErrorMessage(winBackMutation.error, t('TEXT_GENERIC_ERROR'))
    : null;

  return { winBackMutation, sendWinBackMessage, submitError, clearSubmitError };
}
