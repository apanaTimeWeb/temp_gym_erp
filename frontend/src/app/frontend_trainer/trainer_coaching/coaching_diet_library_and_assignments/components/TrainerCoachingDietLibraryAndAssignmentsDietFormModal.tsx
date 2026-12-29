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
import type { TrainerLibraryDietFormModalProps } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsModalFormsProps';
import {
  buildDietFormInitialValues,
  DIET_FORM_EMPTY_DEFAULTS,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsDietFormDefaults';

const FORM_ERROR_KEY_SET = new Set([
  'ERR_PLAN_NAME_MIN',
  'ERR_PLAN_NAME_MAX',
  'ERR_GOAL_REQUIRED',
  'ERR_GOAL_MIN',
  'ERR_GOAL_MAX',
  'ERR_WHOLE_NUMBER',
  'ERR_CALORIES_MIN',
  'ERR_CALORIES_MAX',
  'ERR_PROTEIN_MIN',
  'ERR_PROTEIN_MAX',
  'ERR_CARBS_MIN',
  'ERR_CARBS_MAX',
  'ERR_FATS_MIN',
  'ERR_FATS_MAX',
  'ERR_DESCRIPTION_MAX',
  'ERR_MEALS_MIN',
  'ERR_MEALS_MAX',
]);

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
  const lastPayloadSignatureRef = useRef<Record<string, string>>({});

  const resolveFieldError = (message?: string): string => {
    if (!message) return t('TEXT_GENERIC_REQUEST_ERROR');
    return FORM_ERROR_KEY_SET.has(message) ? t(message) : t('TEXT_GENERIC_REQUEST_ERROR');
  };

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
      delete lastPayloadSignatureRef.current[actionScope];
      onClose();
    });
  };

  useTrainerInfrastructureDialogFocusTrap({ isOpen, dialogRef, onEscape: handleGuardedClose });

  if (!isOpen) return null;

  const handleFormSubmit = async (values: TrainerLibraryDietPlanFormValues) => {
    if (isSaving) return;
    const signature = JSON.stringify(values);
    const prevSignature = lastPayloadSignatureRef.current[actionScope];
    if (prevSignature !== undefined && prevSignature !== signature) {
      clear(actionScope);
    }
    lastPayloadSignatureRef.current[actionScope] = signature;
    const idempotencyKey = begin(actionScope);
    try {
      await onSubmit(values, idempotencyKey);
      clear(actionScope);
      delete lastPayloadSignatureRef.current[actionScope];
    } catch {
      // Keep idempotency key and entered values for identical retry; rotate automatically if edited.
    }
  };

  const handleInvalidSubmit = () => {
    window.requestAnimationFrame(() => {
      const dialog = document.getElementById('diet-form-dialog');
      const invalidEl = dialog?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (invalidEl) {
        invalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        invalidEl.focus();
      }
    });
  };

  return (
    <div className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto" role="presentation">
      <div
        id="diet-form-dialog"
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
            <p className="text-xs text-text-secondary mt-0.5">
              {isEdit ? t('TEXT_DIET_FORM_EDIT_SUBTITLE') : t('TEXT_DIET_FORM_CREATE_SUBTITLE')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGuardedClose}
            aria-label={t('TEXT_CLOSE')}
            disabled={isSaving}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-lg hover:bg-surface-hover text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form
          noValidate
          onSubmit={(event) => {
            void handleSubmit(handleFormSubmit, handleInvalidSubmit)(event);
          }}
          className="min-h-0 flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar"
        >
          {errorMessage && (
            <div className="p-3 bg-danger-bg border border-danger rounded-xl text-danger-text text-sm" role="alert">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="diet-name" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_PLAN_NAME_LABEL')}
              </label>
              <input
                id="diet-name"
                maxLength={120}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'diet-name-error' : undefined}
                {...register('name')}
                placeholder={t('TEXT_PLAN_NAME_PLACEHOLDER')}
                className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.name && <p id="diet-name-error" role="alert" className="text-xs text-danger-text mt-1">{resolveFieldError(errors.name.message)}</p>}
            </div>

            <div>
              <label htmlFor="diet-goal" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_PRIMARY_GOAL_LABEL')}
              </label>
              <select
                id="diet-goal"
                aria-invalid={Boolean(errors.goal)}
                aria-describedby={errors.goal ? 'diet-goal-error' : undefined}
                {...register('goal')}
                className="w-full min-h-11 px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {TRAINER_LIBRARY_GOALS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {t(g.labelKey)}
                  </option>
                ))}
              </select>
              {errors.goal && <p id="diet-goal-error" role="alert" className="text-xs text-danger-text mt-1">{resolveFieldError(errors.goal.message)}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="diet-description" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {t('TEXT_DESCRIPTION_STRATEGY_LABEL')}
            </label>
            <textarea
              id="diet-description"
              rows={2}
              maxLength={300}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'diet-description-error' : undefined}
              {...register('description')}
              placeholder={t('TEXT_DESCRIPTION_STRATEGY_PLACEHOLDER')}
              className="w-full px-3 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-none"
            />
            {errors.description && <p id="diet-description-error" role="alert" className="text-xs text-danger-text mt-1">{resolveFieldError(errors.description.message)}</p>}
          </div>

          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Zap size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
              {t('TEXT_DAILY_NUTRITIONAL_TARGETS')}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-input p-3.5 rounded-xl border border-border">
              <div>
                <label htmlFor="macro-calories" className="block text-xs text-text-secondary mb-1">{t('TEXT_CALORIES_KCAL_LABEL')}</label>
                <input id="macro-calories" type="number" step={1} min={100} max={15000} aria-invalid={Boolean(errors.calories)} aria-describedby={errors.calories ? 'macro-calories-error' : undefined} {...register('calories', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.calories && <p id="macro-calories-error" role="alert" className="text-xs text-danger-text mt-0.5">{resolveFieldError(errors.calories.message)}</p>}
              </div>
              <div>
                <label htmlFor="macro-protein" className="block text-xs text-text-secondary mb-1">{t('TEXT_PROTEIN_G_LABEL')}</label>
                <input id="macro-protein" type="number" step={1} min={0} max={1000} aria-invalid={Boolean(errors.protein)} aria-describedby={errors.protein ? 'macro-protein-error' : undefined} {...register('protein', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.protein && <p id="macro-protein-error" role="alert" className="text-xs text-danger-text mt-0.5">{resolveFieldError(errors.protein.message)}</p>}
              </div>
              <div>
                <label htmlFor="macro-carbs" className="block text-xs text-text-secondary mb-1">{t('TEXT_CARBS_G_LABEL')}</label>
                <input id="macro-carbs" type="number" step={1} min={0} max={2000} aria-invalid={Boolean(errors.carbs)} aria-describedby={errors.carbs ? 'macro-carbs-error' : undefined} {...register('carbs', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.carbs && <p id="macro-carbs-error" role="alert" className="text-xs text-danger-text mt-0.5">{resolveFieldError(errors.carbs.message)}</p>}
              </div>
              <div>
                <label htmlFor="macro-fats" className="block text-xs text-text-secondary mb-1">{t('TEXT_FATS_G_LABEL')}</label>
                <input id="macro-fats" type="number" step={1} min={0} max={1000} aria-invalid={Boolean(errors.fats)} aria-describedby={errors.fats ? 'macro-fats-error' : undefined} {...register('fats', { valueAsNumber: true })} className="w-full min-h-11 px-2.5 py-1.5 bg-card border border-border-input rounded-lg text-sm text-text-primary font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
                {errors.fats && <p id="macro-fats-error" role="alert" className="text-xs text-danger-text mt-0.5">{resolveFieldError(errors.fats.message)}</p>}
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
              className="min-h-11 px-4 py-2 border border-border rounded-xl text-sm font-medium text-text-secondary hover:bg-surface-hover cursor-pointer"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 py-2 bg-primary text-on-primary rounded-xl text-sm font-semibold hover:bg-primary-hover inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSaving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
              <span>{isEdit ? t('TEXT_SAVE_CHANGES') : t('TEXT_CREATE_DIET_PLAN')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
