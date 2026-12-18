"use client";
// RESPONSIBILITY: Modal form for creating, editing, and duplicating Trainer Diet Plans with macro targets and meal builder.
import { useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, X, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useFieldArray, useForm } from 'react-hook-form';
import { TrainerCoachingDietLibraryAndAssignmentsDietFormMealsSection } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/components/TrainerCoachingDietLibraryAndAssignmentsDietFormMealsSection';
import { TRAINER_LIBRARY_GOALS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsConstants';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureUnsavedChangesGuard } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureUnsavedChangesGuard';
import {
  TrainerLibraryDietPlanFormSchema,
  type TrainerLibraryDietPlanFormValues,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/schemas/TrainerCoachingDietLibraryAndAssignmentsDietFormSchema';
import type { TrainerLibraryDietPlan } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';
import {
  buildDietFormInitialValues,
  DIET_FORM_EMPTY_DEFAULTS,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsDietFormDefaults';

export interface TrainerLibraryDietFormModalProps {
  isOpen: boolean;
  plan: TrainerLibraryDietPlan | null;
  templatePlan?: TrainerLibraryDietPlan | null;
  isSaving: boolean;
  errorMessage?: string;
  onClose: () => void;
  onSubmit: (data: TrainerLibraryDietPlanFormValues, idempotencyKey: string) => Promise<void>;
}

/** Validated create/edit/duplicate Diet Plan dialog with retry-safe idempotency and dirty close guard. */
export default function TrainerLibraryDietFormModal({
  isOpen,
  plan,
  templatePlan,
  isSaving,
  errorMessage,
  onClose,
  onSubmit,
}: TrainerLibraryDietFormModalProps) {
  const t = useTranslations('TRAINER_LIBRARY');
  const dialogRef = useRef<HTMLDivElement>(null);
  const isEdit = Boolean(plan);
  const { begin, clear } = useTrainerInfrastructureIdempotencyKey();

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<TrainerLibraryDietPlanFormValues>({
    resolver: zodResolver(TrainerLibraryDietPlanFormSchema),
    defaultValues: DIET_FORM_EMPTY_DEFAULTS,
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'meals' });

  // Effect contract: reset form values whenever the modal opens for a create, edit, or duplicate flow.
  useEffect(() => {
    if (isOpen) reset(buildDietFormInitialValues(plan, templatePlan));
  }, [isOpen, plan, templatePlan, reset]);

  const guardNavigation = useTrainerInfrastructureUnsavedChangesGuard(isDirty && !isSaving);
  const actionScope = plan?.id ?? templatePlan?.id ?? 'new-diet-plan';

  const handleGuardedClose = () => {
    void guardNavigation(() => {
      clear(actionScope);
      onClose();
    });
  };

  useTrainerInfrastructureDialogFocusTrap({ isOpen, dialogRef, onEscape: handleGuardedClose });

  if (!isOpen) return null;

  const handleFormSubmit = async (values: TrainerLibraryDietPlanFormValues) => {
    if (isSaving) return;
    const idempotencyKey = begin(actionScope);
    try {
      await onSubmit(values, idempotencyKey);
      clear(actionScope);
    } catch {
      // Keep idempotency key and entered values for safe retry.
    }
  };

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" role="presentation">
      <div
        ref={dialogRef}
        className="my-auto bg-overlay border border-border rounded-2xl shadow-dialog w-full max-w-2xl max-h-dialog-desktop flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        role="dialog"
        aria-modal="true"
        aria-labelledby="diet-form-title"
        tabIndex={-1}
      >
        <div className="shrink-0 bg-overlay px-5 sm:px-6 py-4 border-b border-border flex items-center justify-between rounded-t-2xl">
          <div>
            <h3 id="diet-form-title" className="text-lg font-bold text-text-primary">
              {isEdit ? t('TEXT_EDIT_DIET_PLAN') : t('TEXT_CREATE_CUSTOM_DIET_PLAN')}
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              {isEdit ? t('TEXT_DIET_FORM_EDIT_SUBTITLE') : t('TEXT_DIET_FORM_CREATE_SUBTITLE')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGuardedClose}
            aria-label={t('TEXT_CLOSE')}
            disabled={isSaving}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-surface-hover text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(handleFormSubmit)} className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {errorMessage && (
            <div className="p-3 bg-danger-bg border border-danger rounded-xl text-danger-text text-sm" role="alert">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="diet-name" className="block text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_PLAN_NAME_LABEL')}
              </label>
              <input
                id="diet-name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'diet-name-error' : undefined}
                {...register('name')}
                placeholder={t('TEXT_PLAN_NAME_PLACEHOLDER')}
                className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.name && <p id="diet-name-error" role="alert" className="text-xs text-danger mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="diet-goal" className="block text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_PRIMARY_GOAL_LABEL')}
              </label>
              <select
                id="diet-goal"
                aria-invalid={Boolean(errors.goal)}
                {...register('goal')}
                className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {TRAINER_LIBRARY_GOALS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {t(g.labelKey)}
                  </option>
                ))}
              </select>
              {errors.goal && <p role="alert" className="text-xs text-danger mt-1">{errors.goal.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="diet-description" className="block text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
              {t('TEXT_DESCRIPTION_STRATEGY_LABEL')}
            </label>
            <textarea
              id="diet-description"
              rows={2}
              {...register('description')}
              placeholder={t('TEXT_DESCRIPTION_STRATEGY_PLACEHOLDER')}
              className="w-full px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-none"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Zap size={18} strokeWidth={2} className="text-warning" aria-hidden="true" />
              {t('TEXT_DAILY_NUTRITIONAL_TARGETS')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-input p-3.5 rounded-xl border border-border">
              <div>
                <label htmlFor="macro-calories" className="block text-xs text-secondary mb-1">{t('TEXT_CALORIES_KCAL_LABEL')}</label>
                <input id="macro-calories" type="number" min={100} max={15000} aria-invalid={Boolean(errors.calories)} {...register('calories', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.calories && <p role="alert" className="text-xs text-danger mt-0.5">{errors.calories.message}</p>}
              </div>
              <div>
                <label htmlFor="macro-protein" className="block text-xs text-secondary mb-1">{t('TEXT_PROTEIN_G_LABEL')}</label>
                <input id="macro-protein" type="number" min={0} max={1000} aria-invalid={Boolean(errors.protein)} {...register('protein', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.protein && <p role="alert" className="text-xs text-danger mt-0.5">{errors.protein.message}</p>}
              </div>
              <div>
                <label htmlFor="macro-carbs" className="block text-xs text-secondary mb-1">{t('TEXT_CARBS_G_LABEL')}</label>
                <input id="macro-carbs" type="number" min={0} max={2000} aria-invalid={Boolean(errors.carbs)} {...register('carbs', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.carbs && <p role="alert" className="text-xs text-danger mt-0.5">{errors.carbs.message}</p>}
              </div>
              <div>
                <label htmlFor="macro-fats" className="block text-xs text-secondary mb-1">{t('TEXT_FATS_G_LABEL')}</label>
                <input id="macro-fats" type="number" min={0} max={1000} aria-invalid={Boolean(errors.fats)} {...register('fats', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.fats && <p role="alert" className="text-xs text-danger mt-0.5">{errors.fats.message}</p>}
              </div>
            </div>
          </div>

          <TrainerCoachingDietLibraryAndAssignmentsDietFormMealsSection
            fields={fields}
            append={append}
            remove={remove}
            register={register}
            watch={watch}
            errors={errors}
          />

          <div className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sticky bottom-0 bg-overlay shrink-0">
            <button
              type="button"
              onClick={handleGuardedClose}
              disabled={isSaving}
              className="min-h-11 px-4 py-2 border border-border rounded-xl text-sm font-medium text-secondary hover:bg-surface-hover cursor-pointer"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 py-2 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSaving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{isEdit ? t('TEXT_SAVE_CHANGES') : t('TEXT_CREATE_DIET_PLAN')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
