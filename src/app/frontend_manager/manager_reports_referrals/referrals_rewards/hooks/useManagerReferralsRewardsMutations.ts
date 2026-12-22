// DATA FLOW: Referral create/claim intent → mutation hook → ManagerReferralsRewardsApi → Query invalidation → referral UI.
'use client';
import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import type { ApiResponse, ValidationErrorItem } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/utils/ManagerReferralsRewardsLocalShowSuccessToast';

import { ManagerReferralsRewardsApi } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.api';
import { ManagerReferralsRewardsQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/api/manager_referrals_rewards.query_keys';
import type { CreateReferralDto } from '@/app/frontend_manager/manager_reports_referrals/referrals_rewards/types/manager_referrals_rewards.types';

/** Domain error preserving optional backend 400 validationErrors for field-level form mapping. */
export class ManagerReferralsRewardsValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage);
    this.name = 'ManagerReferralsRewardsValidationError';
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Owns referral creation and reward-claim mutations, confirmation, idempotency lifecycle, and cache reconciliation.
 * @dependencies Uses ManagerReferralsRewardsApi, ManagerReferralsRewardsQueryKeys, confirmation/toast infrastructure, and module translations.
 * @edge-case Throws ManagerReferralsRewardsValidationError when !res.success so retry keeps the same intent idempotency key and caller draft.
 */
export function useManagerReferralsRewardsMutations() {
  const t = useTranslations('MANAGER_REFERRALS_REWARDS');
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const claimKeyByReferralRef = useRef(new Map<string, string>());
  const createKeyRef = useRef<{ key: string; fingerprint: string } | null>(null);
  const requireSuccess = async <T,>(request: Promise<ApiResponse<T>>, fallbackMessage: string) => {
    const res = await request;
    if (!res.success) throw new ManagerReferralsRewardsValidationError(res.message || fallbackMessage, res.validationErrors);
    return res;
  };
  const createMutation = useMutation({
    mutationFn: ({ dto, idempotencyKey }: { dto: CreateReferralDto; idempotencyKey: string }) =>
      requireSuccess(ManagerReferralsRewardsApi.createReferral(dto, idempotencyKey), 'Unable to log referral'),
    onSuccess: (res) => {
      createKeyRef.current = null;
      ManagerInfrastructureShowSuccessToast(res.message, 'manager-referral-success');
      void queryClient.invalidateQueries({ queryKey: ManagerReferralsRewardsQueryKeys.scopedAll(scope) });
    },
    onError: (err) => ManagerInfrastructureShowErrorToast(err, 'manager-referrals-error'),
  });
  const claimMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(ManagerReferralsRewardsApi.claimReward(id, idempotencyKey), 'Unable to claim reward'),
    onSuccess: (res, variables) => {
      claimKeyByReferralRef.current.delete(variables.id);
      ManagerInfrastructureShowSuccessToast(res.message, `manager-referral-${variables.id}-claim-success`);
      void queryClient.invalidateQueries({ queryKey: ManagerReferralsRewardsQueryKeys.scopedAll(scope) });
    },
    onError: (err, variables) => ManagerInfrastructureShowErrorToast(err, `manager-referral-${variables.id}-claim-error`),
  });
  const createReferral = async (dto: CreateReferralDto) => {
    const fingerprint = JSON.stringify(dto);
    const current = createKeyRef.current;
    const idempotencyKey = current?.fingerprint === fingerprint ? current.key : ManagerInfrastructureIdempotency();
    createKeyRef.current = { key: idempotencyKey, fingerprint };
    return createMutation.mutateAsync({ dto, idempotencyKey });
  };
  const claimReward = async (id: string) => {
    const confirmed = await confirm({ title: t('CONFIRM_REWARD_TITLE'), message: t('CONFIRM_REWARD_MESSAGE'), confirmText: t('CONFIRM_REWARD'), cancelText: t('KEEP'), type: 'warning' });
    if (!confirmed) return;
    const idempotencyKey = claimKeyByReferralRef.current.get(id) ?? ManagerInfrastructureIdempotency();
    claimKeyByReferralRef.current.set(id, idempotencyKey);
    await claimMutation.mutateAsync({ id, idempotencyKey });
  };
  return {
    createReferral,
    isCreating: createMutation.isPending,
    claimReward,
    isClaiming: claimMutation.isPending,
  };
}
