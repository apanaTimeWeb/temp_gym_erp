// RESPONSIBILITY: Renders ManagerPtAssignmentsAssignmentForm's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { useRef } from 'react';

import { Loader2, UserPlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerPtAssignmentsAssignmentForm } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/hooks/useManagerPtAssignmentsAssignmentForm';
import type { ManagerPtAssignmentsAssignmentFormProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_assignment_form.types';

/** @description Renders the ManagerPtAssignmentsAssignmentForm component for its owning Manager frontend boundary. */
export default function ManagerPtAssignmentsAssignmentForm(props: ManagerPtAssignmentsAssignmentFormProps) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const { open, packages, trainers, members, saving } = props;
  const { form, handleClose, submit } = useManagerPtAssignmentsAssignmentForm(props);
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: open, onClose: handleClose });
  const { register, control, formState: { errors, isDirty, isSubmitting } } = form;
  if (!open) return null;

  return (
    <div
      data-testid="manager_pt-managerptassignmentform-dialog"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-pt-assignment-title"
      className="fixed inset-0 z-30 flex justify-end bg-overlay-backdrop"
    >
      <form
        onSubmit={submit}
        className="h-full w-full max-w-md bg-overlay border-s border-border shadow-dialog flex flex-col"
        data-testid="manager_pt-managerptassignmentform-form-1"
      >
        <div className="flex items-center justify-between p-5 border-b border-border bg-header">
          <div className="flex items-center gap-3">
            <UserPlus size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            <h2 id="manager-pt-assignment-title" className="text-lg font-black text-text-primary">{t('COPY_ASSIGN_TRAINER_3')}</h2>
          </div>
          <button
            data-testid="manager_pt-manager-pt-main-dialog-close"
            type="button"
            disabled={saving || isSubmitting}
            onClick={handleClose}
            aria-label={t('COPY_CLOSE_ASSIGNMENT_FORM')}
            className="min-h-11 min-w-11 flex items-center justify-center rounded-full bg-input text-text-secondary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errors.root?.message && (
            <p role="alert" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text">
              {errors.root.message}
            </p>
          )}
          <div>
            <label htmlFor="manager-pt-member-id" className="block text-sm font-bold text-text-primary">{t('COPY_MEMBER_ID')}</label>
            <input
              id="manager-pt-member-id"
              data-testid="manager_pt-manager-pt-main-input-value"
              type="text"
              maxLength={64}
              list="manager-pt-members-datalist"
              placeholder={t('TEXT_MEMBER_ID_PLACEHOLDER')}
              {...register('memberId')}
              className={`mt-1.5 min-h-11 w-full bg-input border rounded-xl px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 ${errors.memberId ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
              aria-label={t('COPY_MEMBER_ID')}
              aria-invalid={errors.memberId ? 'true' : undefined}
              aria-describedby={errors.memberId ? 'managerptassignmentform-memberId-error' : undefined}
            />
            {members && members.length > 0 && (
              <datalist id="manager-pt-members-datalist">
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{`${m.name} (${m.id})`}</option>
                ))}
              </datalist>
            )}
            {errors.memberId && <p id="managerptassignmentform-memberId-error" role="alert" className="text-danger-text text-xs mt-1">{errors.memberId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="manager-managerptassignmentform-field-1" className="block text-sm font-bold text-text-primary">{t('COPY_TRAINER_2')}</label>
            <Controller
              control={control}
              name="trainerId"
              render={({ field }) => (
                <ManagerSearchableDropdown
                  ariaLabel={t('COPY_TRAINER_2')}
                  dataTestId="manager_pt-managerptassignmentform-managersearchabledropdown-1"
                  value={String(field.value ?? '')}
                  onChange={(value) => field.onChange(String(value))}
                  options={trainers.map((trainer) => ({ value: trainer.trainerId, label: trainer.trainerName }))}
                  placeholder={t('COPY_SELECT_TRAINER')}
                />
              )}
            />
            {errors.trainerId && <p id="managerptassignmentform-trainerId-error" role="alert" className="text-danger-text text-xs mt-1">{errors.trainerId.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="manager-managerptassignmentform-field-2" className="block text-sm font-bold text-text-primary">{t('COPY_PT_PACKAGE')}</label>
            <Controller
              control={control}
              name="packageId"
              render={({ field }) => (
                <ManagerSearchableDropdown
                  ariaLabel={t('COPY_PT_PACKAGE')}
                  dataTestId="manager_pt-managerptassignmentform-managersearchabledropdown-2"
                  value={String(field.value ?? '')}
                  onChange={(value) => field.onChange(String(value))}
                  options={packages.map((pkg) => ({ value: pkg.id, label: `${pkg.name} — ${pkg.sessionCount} ${t('COPY_SESSIONS')}` }))}
                  placeholder={t('COPY_SELECT_PACKAGE')}
                />
              )}
            />
            {errors.packageId && <p id="managerptassignmentform-packageId-error" role="alert" className="text-danger-text text-xs mt-1">{errors.packageId.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-bold text-text-primary">
              {t('COPY_START_DATE')}
              <input
                data-testid="manager_pt-manager-pt-main-input-date"
                type="date"
                {...register('startDate')}
                className={`mt-1.5 min-h-11 w-full bg-input border rounded-xl px-4 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 ${errors.startDate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
                aria-invalid={errors.startDate ? 'true' : undefined}
                aria-describedby={errors.startDate ? 'managerptassignmentform-startDate-error' : undefined}
              />
            </label>
            {errors.startDate && <p id="managerptassignmentform-startDate-error" role="alert" className="text-danger-text text-xs mt-1">{errors.startDate.message}</p>}
          </div>

          {isDirty && <p className="text-xs text-text-secondary">{t('COPY_YOU_HAVE_UNSAVED_CHANGES')}</p>}
        </div>

        <div className="p-5 border-t border-border bg-header flex flex-col-reverse sm:flex-row justify-end gap-3">
          <button
            data-testid="manager_pt-manager-pt-main-button-cancel"
            type="button"
            disabled={saving || isSubmitting}
            onClick={handleClose}
            className="min-h-11 px-5 py-2.5 text-sm font-bold text-text-secondary bg-input rounded-xl cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            {t('COPY_CANCEL')}
          </button>
          <button
            data-testid="manager_pt-manager-pt-main-button-submit"
            type="submit"
            aria-busy={saving || isSubmitting}
            disabled={saving || isSubmitting}
            className="min-h-11 min-w-36 flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold bg-primary hover:bg-primary-hover text-on-primary rounded-xl cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
          >
            {saving || isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <UserPlus size={18} strokeWidth={2} aria-hidden="true" />}
            <span>{t('COPY_ASSIGN_TRAINER_2')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
