"use client";
// RESPONSIBILITY: Form body and sticky action footer for the workout plan create/edit/clone modal.
import { Loader2, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, type FieldErrors } from 'react-hook-form';

import TrainerInfrastructureSearchableDropdown from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansTrainerInfrastructureSearchableDropdown';
import TrainerWorkoutExerciseFields from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/components/TrainerCoachingWorkoutPlansExerciseFields';
import { TRAINER_WORKOUT_LEVEL_OPTIONS } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansFormConstants';
import type { TrainerCoachingWorkoutPlansModalFormProps } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansModalProps';
import type { TrainerWorkoutCreateWorkoutFormValues } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansTypes';

const FIELD_ORDER: ReadonlyArray<keyof TrainerWorkoutCreateWorkoutFormValues> = [
  'name',
  'days',
  'focus',
  'duration',
  'startDate',
  'endDate',
  'goal',
  'assignedMemberId',
  'instructions',
];

const FIELD_ID_MAP: Partial<Record<keyof TrainerWorkoutCreateWorkoutFormValues, string>> = {
  name: 'trainer-workout-name',
  days: 'trainer-workout-days',
  focus: 'trainer-workout-focus',
  duration: 'trainer-workout-duration',
  startDate: 'trainer-workout-startDate',
  endDate: 'trainer-workout-endDate',
  goal: 'trainer-workout-goal',
  assignedMemberId: 'trainer-workout-assignedMemberId',
  instructions: 'trainer-workout-instructions',
};

export default function TrainerCoachingWorkoutPlansModalForm({
  control,
  register,
  errors,
  handleSubmit,
  onSubmitForm,
  onCancel,
  isSaving,
}: TrainerCoachingWorkoutPlansModalFormProps) {
  const t = useTranslations('TRAINER_WORKOUT');

  const handleInvalidSubmit = (fieldErrors: FieldErrors<TrainerWorkoutCreateWorkoutFormValues>) => {
    const firstKey = FIELD_ORDER.find((key) => Boolean(fieldErrors[key]));
    const fieldId = firstKey ? FIELD_ID_MAP[firstKey] : undefined;
    if (!fieldId) return;
    const element = document.getElementById(fieldId);
    if (element instanceof HTMLElement) {
      element.scrollIntoView({ block: 'center', behavior: 'auto' });
      element.focus();
    }
  };

  return (
    <form noValidate onSubmit={(event) => { void handleSubmit(onSubmitForm, handleInvalidSubmit)(event); }} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 custom-scrollbar" data-testid="trainer_workout-trainerworkoutmodal-form_2">
      <div>
        <label htmlFor="trainer-workout-name" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_PLAN_NAME')}</label>
        <input
          id="trainer-workout-name"
          type="text"
          maxLength={120}
          {...register('name')}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'trainer-workout-name-error' : undefined}
          className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
            errors.name ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
          } bg-input text-text-primary`}
          data-testid="trainer_workout-trainerworkoutmodal-input_3"
        />
        {errors.name && <p id="trainer-workout-name-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_workout-modal-error_state_121_1">{t(errors.name?.message || '')}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_LEVEL')}</label>
          <Controller
            name="level"
            control={control}
            render={({ field }) => (
              <TrainerInfrastructureSearchableDropdown
                options={TRAINER_WORKOUT_LEVEL_OPTIONS.map((option) => ({ label: t(option.labelKey), value: option.value }))}
                value={field.value}
                onChange={field.onChange}
                placeholder={t('TEXT_SELECT_LEVEL')}
                ariaLabel={t('TEXT_LEVEL')}
                testId="trainer-workout-workout-modal-level"
              />
            )}
          />
        </div>
        <div>
          <label htmlFor="trainer-workout-days" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_DAYS_PER_WEEK')}</label>
          <input
            id="trainer-workout-days"
            type="number"
            min="1"
            max="7"
            step="1"
            {...register('days', { valueAsNumber: true })}
            aria-invalid={Boolean(errors.days)}
            aria-describedby={errors.days ? 'trainer-workout-days-error' : undefined}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.days ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary`}
            data-testid="trainer_workout-trainerworkoutmodal-input_5"
          />
          {errors.days && <p id="trainer-workout-days-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_workout-modal-error_state_151_2">{t(errors.days?.message || '')}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="trainer-workout-focus" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_FOCUS_AREA')}</label>
          <input
            id="trainer-workout-focus"
            type="text"
            maxLength={120}
            placeholder={t('TEXT_E_G_HYPERTROPHY')}
            {...register('focus')}
            aria-invalid={Boolean(errors.focus)}
            aria-describedby={errors.focus ? 'trainer-workout-focus-error' : undefined}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.focus ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary`}
            data-testid="trainer_workout-trainerworkoutmodal-input_6"
          />
          {errors.focus && <p id="trainer-workout-focus-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_workout-modal-error_state_165_3">{t(errors.focus?.message || '')}</p>}
        </div>
        <div>
          <label htmlFor="trainer-workout-duration" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_DURATION')}</label>
          <input
            id="trainer-workout-duration"
            type="text"
            maxLength={60}
            placeholder={t('TEXT_E_G_60_MIN')}
            {...register('duration')}
            aria-invalid={Boolean(errors.duration)}
            aria-describedby={errors.duration ? 'trainer-workout-duration-error' : undefined}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.duration ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary`}
            data-testid="trainer_workout-trainerworkoutmodal-input_7"
          />
          {errors.duration && <p id="trainer-workout-duration-error" role="alert" className="text-danger-text text-xs mt-1" data-testid="trainer_workout-modal-error_state_176_4">{t(errors.duration?.message || '')}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="trainer-workout-goal" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_GOAL')}</label>
          <input
            id="trainer-workout-goal"
            type="text"
            maxLength={200}
            placeholder={t('TEXT_E_G_WEIGHT_LOSS')}
            {...register('goal')}
            aria-invalid={Boolean(errors.goal)}
            className="w-full min-h-11 px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary"
            data-testid="trainer_workout-trainerworkoutmodal-input_8"
          />
        </div>
        <div>
          <label htmlFor="trainer-workout-assignedMemberId" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_ASSIGNED_TO_MEMBER_ID')}</label>
          <input
            id="trainer-workout-assignedMemberId"
            type="text"
            maxLength={120}
            placeholder={t('TEXT_LEAVE_BLANK_FOR_GLOBAL_PLAN')}
            {...register('assignedMemberId')}
            aria-invalid={Boolean(errors.assignedMemberId)}
            className="w-full min-h-11 px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary"
            data-testid="trainer_workout-trainerworkoutmodal-input_9"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="trainer-workout-startDate" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_START_DATE')}</label>
          <input
            id="trainer-workout-startDate"
            type="date"
            {...register('startDate')}
            aria-invalid={Boolean(errors.startDate)}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.startDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary`}
            data-testid="trainer_workout-trainerworkoutmodal-input_10"
          />
          {errors.startDate && <p role="alert" className="text-danger-text text-xs mt-1">{t(errors.startDate.message ?? 'ERR_INVALID_START_DATE')}</p>}
        </div>
        <div>
          <label htmlFor="trainer-workout-endDate" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_END_DATE')}</label>
          <input
            id="trainer-workout-endDate"
            type="date"
            {...register('endDate')}
            aria-invalid={Boolean(errors.endDate)}
            className={`w-full min-h-11 px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${
              errors.endDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
            } bg-input text-text-primary`}
            data-testid="trainer_workout-trainerworkoutmodal-input_11"
          />
          {errors.endDate && <p role="alert" className="text-danger-text text-xs mt-1">{t(errors.endDate.message ?? 'ERR_END_DATE_BEFORE_START')}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="trainer-workout-tags" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_WP_TAGS_LABEL')}</label>
        <input
          id="trainer-workout-tags"
          type="text"
          maxLength={200}
          placeholder={t('TEXT_WP_TAGS_PLACEHOLDER')}
          {...register('tags')}
          className="w-full min-h-11 px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary"
        />
      </div>

      <div>
        <label htmlFor="trainer-workout-instructions" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_INSTRUCTIONS_NOTES')}</label>
        <textarea
          id="trainer-workout-instructions"
          rows={2}
          maxLength={1000}
          placeholder={t('TEXT_E_G_WARM_UP_PROPERLY_BEFORE_STARTING')}
          {...register('instructions')}
          aria-invalid={Boolean(errors.instructions)}
          className="w-full px-3 py-2 border border-border-input rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-input text-text-primary custom-scrollbar"
          data-testid="trainer_workout-trainerworkoutmodal-textarea_12"
        />
      </div>

      <TrainerWorkoutExerciseFields control={control} register={register} />
      {errors.exercises && <p role="alert" className="text-danger-text text-xs" data-testid="trainer_workout-modal-exercise-count-error">{t(errors.exercises.message ?? 'ERR_POSITIVE_NUMBER')}</p>}

      <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 pb-1 flex flex-col-reverse sm:flex-row justify-end gap-2.5 z-10 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 px-4 py-2 border border-border rounded-xl font-semibold text-text-secondary hover:text-text-primary hover:bg-input motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_workout-trainerworkoutmodal-button_13"
        >
          {t('TEXT_CANCEL')}
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl font-semibold text-on-primary bg-primary hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_workout-workout-modal_submit"
        >
          {isSaving
            ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /><span>{t('TEXT_WP_SAVING')}</span></>
            : <><Save size={18} strokeWidth={2} aria-hidden="true" /><span>{t('TEXT_SAVE')}</span></>}
        </button>
      </div>
    </form>
  );
}
