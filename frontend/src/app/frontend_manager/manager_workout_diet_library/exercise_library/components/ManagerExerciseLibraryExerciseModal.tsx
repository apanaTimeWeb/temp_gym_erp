// RESPONSIBILITY: Renders ManagerExerciseLibraryExerciseModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';

import { X, Save, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';

import { EQUIPMENT_OPTIONS, EXERCISE_DIFFICULTY_OPTIONS, MANAGER_WORKOUT_PLANS_DIFFICULTY_LABEL_KEYS } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/constants/manager_workout_plans_shared.constants';
import { useManagerWorkoutPlansExerciseForm } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/hooks/useManagerWorkoutPlansExerciseForm';


/** @description Renders the ManagerExerciseLibraryExerciseModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (3 documented module/import dependencies).. @edge-case Preserves error state, modal lifecycle. */
export default function ManagerExerciseLibraryExerciseModal() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const exerciseT = useTranslations('manager_exercise_library');

  const { form, showExModal, editExId, handleClose, submit } = useManagerWorkoutPlansExerciseForm();
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: showExModal, onClose: handleClose });
  const { register, control, formState: { errors, isSubmitting } } = form;
  if (!showExModal) return null;

  let submitLabel = t('COPY_SAVE');
  if (isSubmitting) {
    submitLabel = t('COPY_SAVING');
  } else if (editExId) {
    submitLabel = t('COPY_UPDATE');
  }

  return (
    <div data-testid="manager_workout-managerworkoutexercisemodal-presentation" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div data-testid="manager_workout-managerworkoutexercisemodal-dialog" ref={dialogRef} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden border-2 border-warning" role="dialog" aria-modal="true" aria-labelledby="manager-workout-exercise-title">
        <div className="flex justify-between items-center p-5 border-b border-border shrink-0 bg-overlay">
          <h3 id="manager-workout-exercise-title" className="font-bold text-lg text-text-primary">{editExId ? t('COPY_EDIT_EXERCISE') : t('COPY_ADD_EXERCISE')}</h3>
          <button
            data-testid="manager_workout-manager-workout-exercise-modal-close-1"
            type="button"
            disabled={isSubmitting}
            aria-label={t('COPY_CLOSE_EXERCISE_FORM')}
            onClick={handleClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text hover:bg-primary-subtle disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer p-2 rounded-md motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form data-testid="manager_workout-managerworkoutexercisemodal-form-1" noValidate onSubmit={submit} className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1 min-h-0">
          {errors.root?.message && (
            <div role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs text-danger-text">
              {errors.root.message}
            </div>
          )}
          <div>
            <label htmlFor="manager-workout-exercise-name" className="block text-sm font-medium text-text-secondary mb-1">{exerciseT('COPY_EXERCISE_NAME')}</label>
            <input data-testid="manager_workout-manager-workout-exercise-modal-manager-workout-exercise-name" id="manager-workout-exercise-name" type="text" maxLength={120} {...register('name')} className={`min-h-11 w-full px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${errors.name ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'} bg-input text-text-primary`} aria-invalid={errors.name ? 'true' : undefined} aria-describedby={errors.name ? 'managerworkoutexercisemodal-name-error' : undefined} />
            {errors.name && <p id="managerworkoutexercisemodal-name-error" data-testid="manager_workout-manager-workout-exercise-modal-status-1" role="alert" className="text-danger-text text-xs mt-1">{String(errors.name.message ?? '')}</p>}
          </div>
          <div>
            <label htmlFor="manager-workout-exercise-muscle" className="block text-sm font-medium text-text-secondary mb-1">{exerciseT('COPY_PRIMARY_MUSCLE')}</label>
            <input data-testid="manager_workout-manager-workout-exercise-modal-manager-workout-exercise-muscle" id="manager-workout-exercise-muscle" type="text" maxLength={200} placeholder={t('COPY_E_G_CHEST_QUADRICEPS')} {...register('muscle')} className={`min-h-11 w-full px-3 py-2 border rounded-lg focus-visible:outline-none focus-visible:ring-2 ${errors.muscle ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'} bg-input text-text-primary`} aria-invalid={errors.muscle ? 'true' : undefined} aria-describedby={errors.muscle ? 'managerworkoutexercisemodal-muscle-error' : undefined} />
            {errors.muscle && <p id="managerworkoutexercisemodal-muscle-error" data-testid="manager_workout-manager-workout-exercise-modal-status-2" role="alert" className="text-danger-text text-xs mt-1">{String(errors.muscle.message ?? '')}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="manager-workout-exercise-equipment" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_EQUIPMENT')}</label>
              <Controller name="equipment" control={control} render={({ field }) => <ManagerSearchableDropdown id="manager-workout-exercise-equipment" disabled={isSubmitting} ariaLabel={t('COPY_EQUIPMENT')} ariaInvalid={Boolean(errors.equipment)} ariaDescribedBy={errors.equipment ? 'managerworkoutexercisemodal-equipment-error' : undefined} dataTestId="manager_workout-managerworkoutexercisemodal-managersearchabledropdown-1" value={field.value} onChange={field.onChange} options={EQUIPMENT_OPTIONS.map((value) => ({ label: value, value }))} data-testid="manager_workout-managerworkoutexercisemodal-searchable-dropdown-1" />} />
              {errors.equipment && <p id="managerworkoutexercisemodal-equipment-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.equipment.message ?? '')}</p>}
            </div>
            <div>
              <label htmlFor="manager-workout-exercise-difficulty" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_DIFFICULTY_2')}</label>
              <Controller name="difficulty" control={control} render={({ field }) => <ManagerSearchableDropdown id="manager-workout-exercise-difficulty" disabled={isSubmitting} ariaLabel={t('COPY_DIFFICULTY_2')} ariaInvalid={Boolean(errors.difficulty)} ariaDescribedBy={errors.difficulty ? 'managerworkoutexercisemodal-difficulty-error' : undefined} dataTestId="manager_workout-managerworkoutexercisemodal-managersearchabledropdown-2" value={field.value} onChange={field.onChange} options={EXERCISE_DIFFICULTY_OPTIONS.map((value) => ({ label: t(MANAGER_WORKOUT_PLANS_DIFFICULTY_LABEL_KEYS[value]), value }))} data-testid="manager_workout-managerworkoutexercisemodal-searchable-dropdown-2" />} />
              {errors.difficulty && <p id="managerworkoutexercisemodal-difficulty-error" role="alert" className="text-danger-text text-xs mt-1">{String(errors.difficulty.message ?? '')}</p>}
            </div>
          </div>
          <div className="sticky bottom-0 bg-overlay border-t border-border pt-3 flex flex-col-reverse sm:flex-row gap-3 shrink-0 z-10">
            <button
              data-testid="manager_workout-manager-workout-exercise-modal-close-2"
              type="button"
              disabled={isSubmitting}
              onClick={handleClose}
              className="flex-1 min-h-11 py-2.5 border border-border rounded-xl text-sm font-medium text-primary-text hover:bg-primary-subtle disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {t('COPY_CANCEL_2')}
            </button>
            <button
              data-testid="manager_workout-manager-workout-exercise-modal-button-submit"
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="min-w-32 flex-1 min-h-11 py-2.5 rounded-xl text-sm font-bold text-on-primary bg-primary hover:bg-primary-hover flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{submitLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const ManagerWorkoutPlansExerciseModal = ManagerExerciseLibraryExerciseModal;

