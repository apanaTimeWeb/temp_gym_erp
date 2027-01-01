"use client";
// RESPONSIBILITY: Owns Trainer Security posture query, React Hook Form state, validation, mutations, and dirty state.
// DATA FLOW: TrainerAccountSecurityApi → TanStack Query/useForm → TrainerAccountSecurityMain.
import { useCallback, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { usePermissions } from '@/lib/usePermissions';

import { TrainerAccountSecurityApi } from '@/app/frontend_trainer/trainer_account/account_security/api/TrainerAccountSecurityProfileApi';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_security/hooks/TrainerAccountSecurityuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_security/hooks/TrainerAccountSecurityuseTrainerInfrastructureIdempotencyKey';
import { useTrainerAccountSecurityProfileMutations } from '@/app/frontend_trainer/trainer_account/account_security/hooks/useTrainerAccountSecurityProfileMutations';
import { TrainerAccountSecurityTrainerPasswordFormSchema } from '@/app/frontend_trainer/trainer_account/account_security/schemas/TrainerAccountSecurityProfileSchema';
import { applyTrainerAccountSecurityValidationErrors } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileConstants';
import { TRAINER_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerSecurityDomainError,
} from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityTrainerInfrastructureUserSafeError';
import type { TrainerAccountSecurityTrainerPasswordFormValues } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileTypes';

/**
 * @description Manages Trainer Security posture read and password update state with tenant-scoped query keys.
 * @dependencies Uses TrainerAccountSecurityApi (1:1 owned endpoints), TanStack Query v5, RHF v7 + Zod, and usePermissions().
 * @edge-case Reuses Idempotency-Key on identical retry, rotates key if user modifies password fields after failure; never persists passwords.
 */
export function useTrainerAccountSecurityProfileLogic() {
  const t = useTranslations('TRAINER_ACCOUNT_SECURITY');
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const lastAttemptRef = useRef<{ current: string; next: string; confirm: string } | null>(null);
  const { user: sessionUser } = usePermissions();
  const tenantId = sessionUser?.tenantId ?? null;
  const branchId = null;
  const userId = sessionUser?.id ?? null;
  const queryScope = useMemo(
    () => ({ tenantId, branchId, userId }),
    [branchId, tenantId, userId],
  );
  const postureQueryKey = useMemo(
    () => TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.posture(queryScope),
    [queryScope],
  );
  const postureQuery = useQuery({
    queryKey: postureQueryKey,
    queryFn: async () => {
      const response = await TrainerAccountSecurityApi.fetchSecurityPosture();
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
    const prev = lastAttemptRef.current;
    // Reuse UUIDv4 key on identical retry; rotate in-memory when edited so BE never returns 409 mismatch.
    if (
      prev !== null &&
      (prev.current !== values.currentPassword ||
        prev.next !== values.newPassword ||
        prev.confirm !== values.confirmPassword)
    ) {
      actionKeys.clear(actionId);
    }
    lastAttemptRef.current = {
      current: values.currentPassword,
      next: values.newPassword,
      confirm: values.confirmPassword,
    };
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
      lastAttemptRef.current = null;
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
  return {
    posture: postureQuery.data ?? null,
    passwordForm,
    changePassword,
    changePasswordPending: updatePasswordPending,
    isDirty: passwordForm.formState.isDirty,
    isPending: postureQuery.isPending,
    isError: postureQuery.isError,
    refetchPosture: postureQuery.refetch,
  };
}
