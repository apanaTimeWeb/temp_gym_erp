"use client";
// RESPONSIBILITY: Owns Trainer Security query, React Hook Form state, validation, mutations, and dirty state.
// DATA FLOW: TrainerAccountSecurityApi → TanStack Query/useForm → TrainerAccountSecurityMain.
import { useCallback, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { getUser } from '@/lib/api';

import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_security/hooks/TrainerAccountSecurityuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_security/hooks/TrainerAccountSecurityuseTrainerInfrastructureIdempotencyKey';
import { TrainerAccountSecurityApi } from '@/app/frontend_trainer/trainer_account/account_security/api/TrainerAccountSecurityProfileApi';
import { TRAINER_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerSecurityDomainError,
} from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityTrainerInfrastructureUserSafeError';
import { useTrainerAccountSecurityProfileMutations } from '@/app/frontend_trainer/trainer_account/account_security/hooks/useTrainerAccountSecurityProfileMutations';
import { applyTrainerAccountSecurityValidationErrors } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileConstants';
import { TrainerAccountSecurityTrainerPasswordFormSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileSchema';
import type { TrainerAccountSecurityTrainerPasswordFormValues } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileTypes';

/**
 * @description Manages Trainer Security profile read and password update state with tenant-scoped query keys.
 * @dependencies Uses TrainerAccountSecurityApi, TanStack Query v5, RHF v7 + Zod, and safe feedback helpers.
 * @edge-case Preserves dirty input and idempotency key on failed save; never leaks raw JS/network error.message.
 */
export function useTrainerAccountSecurityProfileLogic() {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const sessionUser = getUser() as {
    id?: string;
    tenantId?: string | null;
    branchId?: string | null;
  } | null;
  const tenantId = sessionUser?.tenantId ?? null;
  const branchId = sessionUser?.branchId ?? null;
  const userId = sessionUser?.id ?? null;
  const queryScope = useMemo(
    () => ({ tenantId, branchId, userId }),
    [branchId, tenantId, userId],
  );
  const profileQueryKey = useMemo(
    () => TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.profile(queryScope),
    [queryScope],
  );
  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      const response = await TrainerAccountSecurityApi.fetchProfile();
      if (!response.success || !response.data) {
        throw new TrainerSecurityDomainError(
          response.message,
          response.success ? undefined : response.errorCode,
          response.success ? undefined : response.statusCode,
        );
      }
      return response.data;
    },
  });
  const passwordForm = useForm<TrainerAccountSecurityTrainerPasswordFormValues>({
    resolver: zodResolver(TrainerAccountSecurityTrainerPasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    mode: 'onTouched',
  });
  const { updatePassword, updatePasswordPending } = useTrainerAccountSecurityProfileMutations();

  const changePassword = useCallback(async (values: TrainerAccountSecurityTrainerPasswordFormValues) => {
    passwordForm.clearErrors('root');
    const actionId = 'password-update';
    const idempotencyKey = actionKeys.begin(actionId);
    try {
      const response = await updatePassword({ values, idempotencyKey });
      if (!response.success) {
        applyTrainerAccountSecurityValidationErrors(response, passwordForm.setError);
        throw new TrainerSecurityDomainError(response.message, response.errorCode, response.statusCode);
      }
      passwordForm.reset();
      showSuccess(response.message, actionId);
      actionKeys.clear(actionId);
      return response;
    } catch (error) {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const fallback = isOffline ? t('errors.network') : t('errors.unexpected');
      const safeMessage = TrainerInfrastructureUserSafeError(error, fallback);
      passwordForm.setError('root', { message: safeMessage });
      showError(error, `${actionId}-error`);
      throw error;
    }
  }, [actionKeys, passwordForm, showError, showSuccess, t, updatePassword]);
  const user = profileQuery.data ?? null;
  return {
    user,
    passwordForm,
    changePassword,
    changePasswordPending: updatePasswordPending,
    isDirty: passwordForm.formState.isDirty,
    isPending: profileQuery.isPending,
    isError: profileQuery.isError,
    refetchProfile: profileQuery.refetch,
  };
}
