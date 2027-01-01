// DATA FLOW: Exercise form → module-owned mutation hook → exercise API → observable success/error feedback.
'use client';
import { useEffect, useRef } from 'react';
import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import type { FieldErrors } from 'react-hook-form';
import { useForm } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { EMPTY_EXERCISE_FORM } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/constants/manager_workout_plans_form_defaults.constants';
import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/hooks/useManagerWorkoutPlansLogic';
import { useSaveExerciseMutation } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/hooks/useManagerWorkoutPlansMutations';
import { managerExerciseFormSchema } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/schemas/manager_workout_plans_form_forms.schemas';
import type { ExerciseFormValues } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/types/manager_workout_plans_form.types';
import {
  getManagerExerciseLibraryErrorMessage,
  showManagerExerciseLibraryErrorToast,
  showManagerExerciseLibrarySuccessToast,
} from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/utils/ManagerExerciseLibraryErrorToast';

const EXERCISE_FIELD_ORDER: readonly (keyof ExerciseFormValues)[] = ['name', 'muscle', 'equipment', 'difficulty'];
const EXERCISE_FIELD_IDS: Record<keyof ExerciseFormValues, string> = {
  name: 'manager-workout-exercise-name',
  muscle: 'manager-workout-exercise-muscle',
  equipment: 'manager-workout-exercise-equipment',
  difficulty: 'manager-workout-exercise-difficulty',
};

function focusFirstInvalidExerciseField(fieldErrors: FieldErrors<ExerciseFormValues>): void {
  const firstKey = EXERCISE_FIELD_ORDER.find((key) => Boolean(fieldErrors[key]));
  if (!firstKey || typeof document === 'undefined') return;
  const element = document.getElementById(EXERCISE_FIELD_IDS[firstKey]);
  if (!element) return;
  element.scrollIntoView?.({ block: 'center' });
  element.focus?.();
}

export function useManagerWorkoutPlansExerciseForm() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const saveKeyRef = useRef<string | null>(null);
  const lastSubmittedPayloadRef = useRef<string | null>(null);
  const { showExModal, setShowExModal, editExId, exForm } = useManagerWorkoutPlansLogic();
  const saveMutation = useSaveExerciseMutation();
  const form = useForm<ExerciseFormValues>({ resolver: zodResolver(managerExerciseFormSchema), defaultValues: exForm ?? EMPTY_EXERCISE_FORM });
  const { reset } = form;

  // Rehydrate the form when a new modal intent or edit record is opened; do not reset on field edits.
  useEffect(() => {
    if (showExModal) reset(exForm ?? EMPTY_EXERCISE_FORM);
  }, [exForm, reset, showExModal]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showExModal && form.formState.isDirty);
  const handleClose = () => {
    if (saveMutation.isPending || form.formState.isSubmitting) return;
    void confirmAndClose(() => {
      saveKeyRef.current = null;
      lastSubmittedPayloadRef.current = null;
      setShowExModal(false);
    });
  };

  const handleValidSubmit = async (values: ExerciseFormValues) => {
    try {
      const businessDto = {
        id: editExId || undefined,
        name: values.name,
        equipment: values.equipment,
        difficulty: values.difficulty,
        muscleGroup: values.muscle.split(',').map((item) => item.trim()).filter(Boolean),
      };
      const payloadFingerprint = JSON.stringify(businessDto);
      const idempotencyKey = saveKeyRef.current && lastSubmittedPayloadRef.current === payloadFingerprint
        ? saveKeyRef.current
        : ManagerInfrastructureIdempotency();
      saveKeyRef.current = idempotencyKey;
      lastSubmittedPayloadRef.current = payloadFingerprint;
      const response = await saveMutation.mutateAsync({ ...businessDto, idempotencyKey });
      showManagerExerciseLibrarySuccessToast(response.message, `manager-workout-exercise-${editExId ?? 'new'}-save-success`);
      saveKeyRef.current = null;
      lastSubmittedPayloadRef.current = null;
      form.reset(values);
      setShowExModal(false);
    } catch (error: unknown) {
      const message = getManagerExerciseLibraryErrorMessage(error, t('TEXT_GENERIC_ERROR'));
      form.setError('root', { message });
      showManagerExerciseLibraryErrorToast(error, `manager-workout-exercise-${editExId ?? 'new'}-save-error`, t('TEXT_GENERIC_ERROR'));
    }
  };

  const submit = (event?: BaseSyntheticEvent) => form.handleSubmit(handleValidSubmit, focusFirstInvalidExerciseField)(event);

  return { form, showExModal, editExId, saving: saveMutation.isPending, handleClose, submit };
}
