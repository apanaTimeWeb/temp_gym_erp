// RESPONSIBILITY: Renders ManagerWorkoutPlanManagementModal's feature UI and orchestrates form submission via useManagerWorkoutPlansForm.
'use client';
import { useRef } from 'react';

import { Loader2, Save, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';

import { MANAGER_WORKOUT_PLANS_LEVELS } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans_form.constants';
import { MANAGER_WORKOUT_PLANS_MAX_DAYS, MANAGER_WORKOUT_PLANS_MAX_EXERCISES } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/constants/manager_workout_plans_shared.constants';
import { useManagerWorkoutPlansForm } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansForm';

const numberInputParser = {
  setValueAs: (val: unknown) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
};

/** @description Renders the accessible modal form for creating or editing workout plans. */
export default function ManagerWorkoutPlanManagementModal() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const tOwn = useTranslations('manager_workout_plan_management');

  const { form, showWkModal, editWkId, saving, handleClose, submit } = useManagerWorkoutPlansForm();
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: showWkModal, onClose: handleClose });
  const { register, control, formState: { errors, isSubmitting } } = form;
  if (!showWkModal) return null;

  const isBusy = saving || isSubmitting;
  const submitLabel = isBusy ? t('COPY_SAVING') : editWkId ? t('COPY_UPDATE') : t('COPY_SAVE');
  const inputClass = (hasError: boolean) =>
    `min-h-11 w-full px-3 py-2 border rounded-lg bg-input text-text-primary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 ${hasError ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-warning'}`;

  return (
    <div data-testid="manager_workout-managerworkoutmodal-presentation" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div data-testid="manager_workout-managerworkoutmodal-dialog" ref={dialogRef} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden border-2 border-warning" role="dialog" aria-modal="true" aria-labelledby="manager-workout-title">
        <div className="flex justify-between items-center p-5 border-b border-border shrink-0 bg-overlay">
          <div>
            <h3 id="manager-workout-title" className="font-bold text-lg text-text-primary">{editWkId ? t('COPY_EDIT_WORKOUT_PLAN') : t('COPY_ADD_WORKOUT_PLAN')}</h3>
            <p className="text-xs text-text-secondary">{tOwn('TEXT_REQUIRED_FIELD_HINT')}</p>
          </div>
          <button
            data-testid="manager_workout-manager-workout-modal-close-1"
            type="button"
            disabled={isBusy}
            aria-label={t('COPY_CLOSE_WORKOUT_FORM')}
            onClick={handleClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-primary-subtle p-2 rounded-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          ><X size={18} strokeWidth={2} aria-hidden="true" /></button>
        </div>
        <form data-testid="manager_workout-managerworkoutmodal-form-1" noValidate onSubmit={submit} className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
          {errors.root?.message && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">{errors.root.message}</div>
          )}
          <div>
            <label htmlFor="manager-workout-name" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_PLAN_NAME')}</label>
            <input data-testid="manager_workout-manager-workout-modal-manager-workout-name" id="manager-workout-name" type="text" maxLength={100} disabled={isBusy} aria-required="true" {...register('name')} className={inputClass(Boolean(errors.name))} aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'managerworkoutmodal-name-error' : undefined} />
            {errors.name && <p id="managerworkoutmodal-name-error" data-testid="manager_workout-manager-workout-modal-status-1" role="alert" className="text-danger-text text-xs mt-1">{String(errors.name.message ?? '')}</p>}
          </div>
          <div>
            <label htmlFor="manager-workout-level" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_LEVEL')}</label>
            <Controller name="level" control={control} render={({ field }) => <ManagerSearchableDropdown id="manager-workout-level" ariaLabel={t('COPY_LEVEL')} ariaInvalid={Boolean(errors.level)} ariaDescribedBy={errors.level ? 'managerworkoutmodal-level-error' : undefined} disabled={isBusy} dataTestId="manager_workout-managerworkoutmodal-managersearchabledropdown-1" options={MANAGER_WORKOUT_PLANS_LEVELS.map((option) => ({ value: option.value, label: t(option.labelKey) }))} value={field.value} onChange={field.onChange} />} />
            {errors.level && <p id="managerworkoutmodal-level-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.level.message ?? '')}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="manager-workout-days" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_DAYS')} *</label>
              <input data-testid="manager_workout-manager-workout-modal-manager-workout-days" id="manager-workout-days" type="number" min="1" max={MANAGER_WORKOUT_PLANS_MAX_DAYS} step="1" disabled={isBusy} aria-required="true" {...register('days', numberInputParser)} className={inputClass(Boolean(errors.days))} aria-invalid={errors.days ? 'true' : undefined} aria-describedby={errors.days ? 'managerworkoutmodal-days-error' : undefined} />
              {errors.days && <p id="managerworkoutmodal-days-error" data-testid="manager_workout-manager-workout-modal-status-2" role="alert" className="text-danger-text text-xs mt-1">{String(errors.days.message ?? '')}</p>}
            </div>
            <div>
              <label htmlFor="manager-workout-exercises" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_EXERCISES_1')} *</label>
              <input data-testid="manager_workout-manager-workout-modal-manager-workout-exercises" id="manager-workout-exercises" type="number" min="1" max={MANAGER_WORKOUT_PLANS_MAX_EXERCISES} step="1" disabled={isBusy} aria-required="true" {...register('exercises', numberInputParser)} className={inputClass(Boolean(errors.exercises))} aria-invalid={errors.exercises ? 'true' : undefined} aria-describedby={errors.exercises ? 'managerworkoutmodal-exercises-error' : undefined} />
              {errors.exercises && <p id="managerworkoutmodal-exercises-error" data-testid="manager_workout-manager-workout-modal-status-3" role="alert" className="text-danger-text text-xs mt-1">{String(errors.exercises.message ?? '')}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="manager-workout-focus" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_FOCUS_1')} *</label>
              <input data-testid="manager_workout-manager-workout-modal-manager-workout-focus" id="manager-workout-focus" type="text" maxLength={80} disabled={isBusy} aria-required="true" {...register('focus')} className={inputClass(Boolean(errors.focus))} aria-invalid={errors.focus ? 'true' : undefined} aria-describedby={errors.focus ? 'managerworkoutmodal-focus-error' : undefined} />
              {errors.focus && <p id="managerworkoutmodal-focus-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.focus.message ?? '')}</p>}
            </div>
            <div>
              <label htmlFor="manager-workout-duration" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_DURATION')} *</label>
              <input data-testid="manager_workout-manager-workout-modal-manager-workout-duration" id="manager-workout-duration" type="text" maxLength={40} disabled={isBusy} aria-required="true" {...register('duration')} className={inputClass(Boolean(errors.duration))} aria-invalid={errors.duration ? 'true' : undefined} aria-describedby={errors.duration ? 'managerworkoutmodal-duration-error' : undefined} />
              {errors.duration && <p id="managerworkoutmodal-duration-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.duration.message ?? '')}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="manager-workout-tags" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_TAGS')}</label>
            <input data-testid="manager_workout-manager-workout-modal-manager-workout-tags" id="manager-workout-tags" type="text" maxLength={200} disabled={isBusy} placeholder={t('COPY_STRENGTH_BEGINNER')} aria-invalid={errors.tags ? 'true' : undefined} aria-describedby={errors.tags ? 'managerworkoutmodal-tags-error' : undefined} {...register('tags')} className={inputClass(Boolean(errors.tags))} />
            {errors.tags && <p id="managerworkoutmodal-tags-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.tags.message ?? '')}</p>}
          </div>
          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex flex-col-reverse sm:flex-row gap-3 shrink-0 z-10">
            <button data-testid="manager_workout-manager-workout-modal-close-2" type="button" disabled={isBusy} onClick={handleClose} className="flex-1 min-h-11 py-2.5 border border-border rounded-xl text-sm font-medium text-primary-text hover:bg-primary-subtle cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none">{t('COPY_CANCEL_1')}</button>
            <button data-testid="manager_workout-manager-workout-modal-button-submit" type="submit" disabled={isBusy} aria-busy={isBusy} className="min-w-32 flex-1 min-h-11 py-2.5 rounded-xl text-sm font-bold text-on-primary bg-primary hover:bg-primary-hover flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none">
              {isBusy ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ManagerWorkoutPlansModal = ManagerWorkoutPlanManagementModal;
