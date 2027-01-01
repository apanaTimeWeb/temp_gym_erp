"use client";
// RESPONSIBILITY: Form modal shell for creating, editing, or cloning a workout plan in Coaching Workout Plans.
import { useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';

import TrainerCoachingWorkoutPlansModalForm from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansModalForm';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureUnsavedChangesGuard';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansFilters';
import { useTrainerWorkoutMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansMutations';
import { useTrainerWorkoutsQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/useTrainerCoachingWorkoutPlansQuery';
import { TrainerWorkoutCreateWorkoutPlanSchema, TrainerWorkoutEMPTY_WORKOUT_FORM } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/schemas/TrainerCoachingWorkoutPlansDomainSchemas';
import { useTrainerWorkoutStore } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/state/useTrainerCoachingWorkoutPlansStore';
import type { TrainerWorkoutCreateWorkoutFormValues } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';

export default function TrainerWorkoutModal() {
  const t = useTranslations('TRAINER_WORKOUT');
  const dialogRef = useRef<HTMLDivElement>(null);
  const { showWkModal, setShowWkModal, editWorkoutId, setEditWorkoutId, cloneSourceWorkout, setCloneSourceWorkout } = useTrainerWorkoutStore();
  const { search, category, page, sortBy, sortDirection } = useTrainerWorkoutFilters();
  const { data: workoutData } = useTrainerWorkoutsQuery(search, category, page, sortBy, sortDirection, showWkModal && Boolean(editWorkoutId));
  const editWorkout = workoutData?.workouts.find((workout) => workout.id === editWorkoutId) ?? null;
  const { createWorkout, createWorkoutPending, updateWorkout, updateWorkoutPending } = useTrainerWorkoutMutations();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<TrainerWorkoutCreateWorkoutFormValues>({
    resolver: zodResolver(TrainerWorkoutCreateWorkoutPlanSchema),
    defaultValues: TrainerWorkoutEMPTY_WORKOUT_FORM,
    mode: 'onTouched',
  });

  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const lastPayloadSignatureRef = useRef<Record<string, string>>({});
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();

  const copySuffix = t('TEXT_WP_COPY_SUFFIX');

  useEffect(() => {
    if (showWkModal && !isDirty && !createWorkoutPending && !updateWorkoutPending) {
      if (editWorkout) {
        reset({
          name: editWorkout.name,
          level: editWorkout.level,
          days: editWorkout.days,
          exercises: editWorkout.workoutExercises === undefined ? editWorkout.exercises : editWorkout.workoutExercises.length,
          focus: editWorkout.focus,
          duration: editWorkout.duration,
          tags: editWorkout.tags.join(', '),
          goal: editWorkout.goal ?? '',
          startDate: editWorkout.startDate ?? '',
          endDate: editWorkout.endDate ?? '',
          instructions: editWorkout.instructions ?? '',
          assignedMemberId: editWorkout.assignedMemberId ?? '',
          workoutExercises: editWorkout.workoutExercises,
        });
      } else if (cloneSourceWorkout) {
        reset({
          name: `${cloneSourceWorkout.name} ${copySuffix}`,
          level: cloneSourceWorkout.level,
          days: cloneSourceWorkout.days,
          exercises: cloneSourceWorkout.workoutExercises === undefined ? cloneSourceWorkout.exercises : cloneSourceWorkout.workoutExercises.length,
          focus: cloneSourceWorkout.focus,
          duration: cloneSourceWorkout.duration,
          tags: cloneSourceWorkout.tags.join(', '),
          goal: cloneSourceWorkout.goal ?? '',
          startDate: '',
          endDate: '',
          instructions: cloneSourceWorkout.instructions ?? '',
          assignedMemberId: '',
          workoutExercises: cloneSourceWorkout.workoutExercises,
        });
      } else {
        reset(TrainerWorkoutEMPTY_WORKOUT_FORM);
      }
    }
  }, [showWkModal, editWorkout, cloneSourceWorkout, reset, isDirty, createWorkoutPending, updateWorkoutPending, copySuffix]);

  const isSaving = createWorkoutPending || updateWorkoutPending;
  const closeAndReset = () => {
    setEditWorkoutId(null);
    setCloneSourceWorkout(null);
    setShowWkModal(false);
  };

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(isDirty && !isSaving);
  useTrainerInfrastructureDialogFocusTrap({ isOpen: showWkModal, dialogRef, onEscape: () => void guardNavigation(closeAndReset) });

  const handleWorkoutFormSubmit = async (data: TrainerWorkoutCreateWorkoutFormValues) => {
    const templateExercises = editWorkout?.workoutExercises === undefined && editWorkout ? editWorkout.exercises : undefined;
    const exerciseCount = editWorkout && templateExercises !== undefined
      ? data.exercises
      : (data.workoutExercises?.length ?? data.exercises ?? 0);
    const dto = TrainerWorkoutCreateWorkoutPlanSchema.parse({ ...data, exercises: exerciseCount });
    const actionId = editWorkout ? `update-workout-${editWorkout.id}` : 'create-workout';
    const signature = JSON.stringify(dto);
    if (lastPayloadSignatureRef.current[actionId] && lastPayloadSignatureRef.current[actionId] !== signature) actionKeys.clear(actionId);
    lastPayloadSignatureRef.current[actionId] = signature;
    const key = actionKeys.begin(actionId);
    try {
      const response = editWorkout
        ? await updateWorkout({ id: editWorkout.id, dto, idempotencyKey: key })
        : await createWorkout({ dto, idempotencyKey: key });
      showSuccess(response.message, actionId);
      reset(dto);
      actionKeys.clear(actionId);
      delete lastPayloadSignatureRef.current[actionId];
      closeAndReset();
    } catch (error) {
      showError(error, actionId);
    }
  };

  if (!showWkModal) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-3 sm:p-4" role="presentation">
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-2xl flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden" ref={dialogRef} role="dialog" aria-modal={true} aria-labelledby="trainer-workout-modal-title">
        <div className="flex justify-between items-center p-4 sm:p-5 border-b border-border shrink-0 bg-overlay">
          <h3 id="trainer-workout-modal-title" className="font-bold text-lg text-text-primary">
            {editWorkout ? t('TEXT_EDIT_WORKOUT_PLAN') : cloneSourceWorkout ? t('TEXT_WP_CLONE_WORKOUT_PLAN') : t('TEXT_ADD_WORKOUT_PLAN')}
          </h3>
          <button
            type="button"
            onClick={() => void guardNavigation(closeAndReset)}
            className="min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-primary-subtle p-2 rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_CANCEL')}
            data-testid="trainer_workout-trainerworkoutmodal-button_1"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <TrainerCoachingWorkoutPlansModalForm
          control={control}
          register={register}
          errors={errors}
          handleSubmit={handleSubmit}
          onSubmitForm={handleWorkoutFormSubmit}
          onCancel={() => void guardNavigation(closeAndReset)}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}
