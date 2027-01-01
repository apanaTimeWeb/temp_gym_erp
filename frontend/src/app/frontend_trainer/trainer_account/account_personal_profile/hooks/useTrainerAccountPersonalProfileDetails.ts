'use client';
// DATA FLOW: Profile form state → details hook → Profile API client → TanStack Query cache/invalidation → Profile view.
// RESPONSIBILITY: Personal-profile form and server state, excluding the Security/password workflow.
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { usePermissions } from '@/lib/usePermissions';
import { TrainerProfileApi } from '@/app/frontend_trainer/trainer_account/account_personal_profile/api/TrainerAccountPersonalProfileProfileApi';
import { TrainerProfileFormSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileSchema';
import {
  applyTrainerProfileValidationErrors,
  toTrainerProfileFormValues,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';
import { TRAINER_PROFILE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerProfileDomainError,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileTrainerInfrastructureUserSafeError';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureIdempotencyKey';
import type { TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

export function useTrainerAccountPersonalProfileDetails() {
  const t = useTranslations('TRAINER_PROFILE');
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const keys = useTrainerInfrastructureIdempotencyKey();
  const queryClient = useQueryClient();
  const { user: sessionUser } = usePermissions();
  const tenantId = sessionUser?.tenantId ?? null;
  const branchId = null;
  const userId = sessionUser?.id ?? null;
  const lastPayloadSignatureRef = useRef<string | null>(null);
  const queryScope = useMemo(
    () => ({ tenantId, branchId, userId }),
    [branchId, tenantId, userId],
  );
  const profileQueryKey = useMemo(
    () => TRAINER_PROFILE_QUERY_KEYS.profile(queryScope),
    [queryScope],
  );
  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      const response = await TrainerProfileApi.fetchProfile();
      if (!response.success || !response.data) {
        throw new TrainerProfileDomainError(
          response.message,
          response.success ? undefined : response.errorCode,
          response.success ? undefined : response.statusCode,
        );
      }
      return response.data;
    },
  });
  const form = useForm<TrainerProfileFormValues>({
    resolver: zodResolver(TrainerProfileFormSchema),
    defaultValues: {
      name: '',
      phone: '',
      specialization: [],
      bio: '',
      experienceYears: undefined,
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      accountHolderName: '',
      upiId: '',
    },
    mode: 'onTouched',
  });
  const { reset } = form;
  const isDirty = form.formState.isDirty;
  const lastHydratedUpdatedAtRef = useRef<number>(0);
  const name = profileQuery.data?.name;
  const phone = profileQuery.data?.phone;
  const specialization = profileQuery.data?.specialization;
  // Do not overwrite unsubmitted edits when a background refetch arrives.
  useEffect(() => {
    const dataUpdatedAt = profileQuery.dataUpdatedAt;
    if (
      isDirty ||
      name === undefined ||
      phone === undefined ||
      specialization === undefined ||
      !profileQuery.data ||
      lastHydratedUpdatedAtRef.current === dataUpdatedAt
    ) {
      return;
    }
    lastHydratedUpdatedAtRef.current = dataUpdatedAt;
    reset(toTrainerProfileFormValues(profileQuery.data));
  }, [isDirty, name, phone, specialization, profileQuery.data, profileQuery.dataUpdatedAt, reset]);
  const mutation = useMutation({
    mutationFn: ({ values, idempotencyKey }: { values: TrainerProfileFormValues; idempotencyKey: string }) =>
      TrainerProfileApi.updateProfile(values, idempotencyKey),
    onSuccess: (response) => {
      if (!response.success || !response.data) return;
      queryClient.setQueryData(profileQueryKey, response.data);
      void queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
  const saveProfile = useCallback(async (values: TrainerProfileFormValues) => {
    form.clearErrors('root');
    const actionId = 'profile-update';
    const payloadSignature = JSON.stringify(values);
    // Reuse the UUIDv4 key on identical retries; rotate if payload changed so BE never returns 409 mismatch.
    if (lastPayloadSignatureRef.current !== null && lastPayloadSignatureRef.current !== payloadSignature) {
      keys.clear(actionId);
    }
    lastPayloadSignatureRef.current = payloadSignature;
    try {
      const response = await mutation.mutateAsync({ values, idempotencyKey: keys.begin(actionId) });
      if (!response.success || !response.data) {
        applyTrainerProfileValidationErrors(response, form.setError);
        throw new TrainerProfileDomainError(
          response.message,
          response.success ? undefined : response.errorCode,
          response.success ? undefined : response.statusCode,
        );
      }
      reset(toTrainerProfileFormValues(response.data));
      keys.clear(actionId);
      lastPayloadSignatureRef.current = null;
      showSuccess(response.message, actionId);
      return response;
    } catch (error) {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const fallback = isOffline ? t('errors.network') : t('errors.unexpected');
      const safeMessage = TrainerInfrastructureUserSafeError(error, fallback);
      form.setError('root', { message: safeMessage });
      showError(error, `${actionId}-error`);
      throw error;
    }
  }, [form, keys, mutation, reset, showError, showSuccess, t]);
  return {
    profileForm: form, isDirty, user: profileQuery.data ?? null,
    isPending: profileQuery.isPending, isError: profileQuery.isError,
    refetchProfile: profileQuery.refetch, saveProfile, saveProfilePending: mutation.isPending,
  };
}
