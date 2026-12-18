'use client';
// DATA FLOW: Profile form state → details hook → Profile API client → TanStack Query cache/invalidation → Profile view.
// RESPONSIBILITY: Personal-profile form and server state, excluding the Security/password workflow.
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { getUser } from '@/lib/api';
import { TrainerProfileApi } from '@/app/frontend_trainer/trainer_account/account_personal_profile/api/TrainerAccountPersonalProfileProfileApi';
import { TrainerProfileFormSchema } from '@/app/frontend_trainer/trainer_account/account_personal_profile/schemas/TrainerAccountPersonalProfileProfileSchema';
import {
  applyTrainerProfileValidationErrors,
  toTrainerProfileFormValues,
} from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileConstants';
import { TRAINER_PROFILE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileQueryKeys';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_personal_profile/hooks/TrainerAccountPersonalProfileuseTrainerInfrastructureIdempotencyKey';
import type { TrainerProfileFormValues } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

export function useTrainerAccountPersonalProfileDetails() {
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const keys = useTrainerInfrastructureIdempotencyKey();
  const queryClient = useQueryClient();
  const sessionUser = getUser();
  const tenantId = sessionUser?.tenantId ?? sessionUser?.gymId ?? undefined;
  const userId = sessionUser?.id ?? undefined;
  const queryScope = useMemo(
    () => (tenantId || userId ? { tenantId, userId } : undefined),
    [tenantId, userId],
  );
  const profileQueryKey = useMemo(
    () => TRAINER_PROFILE_QUERY_KEYS.profile(queryScope),
    [queryScope],
  );
  const profileQuery = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      const response = await TrainerProfileApi.fetchProfile();
      if (!response.success || !response.data) throw new Error(response.message);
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
    try {
      const response = await mutation.mutateAsync({ values, idempotencyKey: keys.begin(actionId) });
      if (!response.success || !response.data) {
        applyTrainerProfileValidationErrors(response, form.setError);
        throw new Error(response.message);
      }
      reset(toTrainerProfileFormValues(response.data));
      keys.clear(actionId);
      showSuccess(response.message, actionId);
      return response;
    } catch (error) {
      form.setError('root', {
        message: error instanceof Error ? error.message : '',
      });
      showError(error, `${actionId}-error`);
      throw error;
    }
  }, [form, keys, mutation, reset, showError, showSuccess]);
  return {
    profileForm: form, isDirty, user: profileQuery.data ?? null,
    isPending: profileQuery.isPending, isError: profileQuery.isError,
    refetchProfile: profileQuery.refetch, saveProfile, saveProfilePending: mutation.isPending,
  };
}
