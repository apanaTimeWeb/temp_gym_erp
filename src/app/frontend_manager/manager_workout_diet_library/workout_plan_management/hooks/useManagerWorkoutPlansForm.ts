// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useEffect, useRef } from 'react';
import type { BaseSyntheticEvent } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { EMPTY_WORKOUT_FORM } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans_form_defaults.constants';
import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansLogic';
import { useSaveWorkoutMutation } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansMutations';
import { managerWorkoutFormSchema } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/schemas/manager_workout_plans_form_forms.schemas';
import type { WorkoutFormInput, WorkoutFormValues } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/types/manager_workout_plans_form.types';

/**
 * @description Coordinates Workout Plan form validation, unsaved-change protection, and payload-fingerprinted idempotent submission.
 * @dependencies Uses ManagerInfrastructureIdempotency, toast utilities, unsaved-changes guard, and useManagerWorkoutPlansLogic.
 * @edge-case Blocks modal dismissal during an active submission and reuses Idempotency-Key strictly for identical retry payloads.
 */
export function useManagerWorkoutPlansForm() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const saveKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const { showWkModal, setShowWkModal, editWkId, wkForm } = useManagerWorkoutPlansLogic();
  const saveMutation = useSaveWorkoutMutation();
  const form = useForm<WorkoutFormInput, unknown, WorkoutFormValues>({
    resolver: zodResolver(managerWorkoutFormSchema),
    defaultValues: wkForm ?? EMPTY_WORKOUT_FORM,
  });

  useEffect(() => {
    if (showWkModal) {
      form.reset(wkForm ?? EMPTY_WORKOUT_FORM);
    }
    saveKeyRef.current = null;
  }, [form, showWkModal, wkForm, editWkId]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(
    showWkModal && form.formState.isDirty,
  );

  const handleClose = () => {
    if (saveMutation.isPending || form.formState.isSubmitting) return;
    void confirmAndClose(() => {
      saveKeyRef.current = null;
      setShowWkModal(false);
    });
  };

  const handleValidSubmit = async (values: WorkoutFormValues) => {
    form.clearErrors('root');
    const tags = values.tags.split(',').map((tag: string) => tag.trim()).filter(Boolean);
    const fingerprint = JSON.stringify({ id: editWkId ?? null, ...values, tags });
    const idempotencyKey =
      saveKeyRef.current?.fingerprint === fingerprint
        ? saveKeyRef.current.key
        : ManagerInfrastructureIdempotency();
    saveKeyRef.current = { fingerprint, key: idempotencyKey };

    try {
      const response = await saveMutation.mutateAsync({
        ...values,
        id: editWkId || undefined,
        tags,
        idempotencyKey,
      });
      ManagerInfrastructureShowSuccessToast(response.message, `manager-workout-${editWkId ?? 'new'}-save-success`);
      saveKeyRef.current = null;
      form.reset(values);
      setShowWkModal(false);
    } catch (error: unknown) {
      form.setError('root', { message: ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      ManagerInfrastructureShowErrorToast(error, `manager-workout-${editWkId ?? 'new'}-save-error`);
    }
  };

  const submit = (event?: BaseSyntheticEvent) => form.handleSubmit(handleValidSubmit)(event);
  return { form, showWkModal, editWkId, saving: saveMutation.isPending, handleClose, submit };
}
