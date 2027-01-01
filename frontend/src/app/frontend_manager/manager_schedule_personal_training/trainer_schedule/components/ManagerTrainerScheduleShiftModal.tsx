// RESPONSIBILITY: Renders ManagerTrainerScheduleShiftModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { useRef } from 'react';
import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, useWatch } from 'react-hook-form';

import ManagerSearchableDropdown from '@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown';

import { SHIFT_DAYS, SHIFT_STATUS_OPTIONS, TIME_OPTIONS } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_shared.constants';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLocalDialogFocusTrap';
import { useManagerTrainerScheduleShiftForm } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleShiftForm';

/** @description Renders the ManagerTrainerScheduleShiftModal component for its owning Manager frontend boundary. */
export default function ManagerTrainerScheduleShiftModal() {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const { open, editShift, saving, form, submit, handleClose, trainers } = useManagerTrainerScheduleShiftForm();
  const dialogRef = useRef<HTMLDivElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: open, onClose: handleClose });
  const { register, control, formState: { errors, isSubmitting } } = form;

  const currentStatus = useWatch({ control, name: 'status' });
  const currentTrainerId = useWatch({ control, name: 'trainerId' });

  if (!open) return null;

  return (
    <div data-testid="manager_schedule-managerscheduleshiftmodal-dialog" className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="manager-schedule-shift-title" className="my-auto bg-overlay border border-border rounded-2xl shadow-dialog w-full max-w-md max-h-dialog-desktop flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-6 pb-4 border-b border-border shrink-0 bg-overlay">
          <h2 id="manager-schedule-shift-title" className="text-lg font-bold text-text-primary">{editShift ? t('COPY_EDIT_SHIFT_2') : t('COPY_ADD_SHIFT')}</h2>
          <button
            data-testid="manager_schedule-manager-schedule-shift-modal-close-1"
            type="button"
            disabled={saving || isSubmitting}
            onClick={handleClose}
            className="p-1.5 rounded-lg min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-input text-text-secondary hover:text-primary-text cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            aria-label={t('COPY_CLOSE_SHIFT_FORM')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <form noValidate onSubmit={submit} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 custom-scrollbar" data-testid="manager_schedule-managerscheduleshiftmodal-form-1">
          {errors.root?.message && (
            <p role="alert" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs text-danger-text">
              {errors.root.message}
            </p>
          )}
          <div>
            <span className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_TRAINER_1')}</span>
            <Controller
              control={control}
              name="trainerId"
              render={({ field }) => (
                <ManagerSearchableDropdown
                  ariaLabel={t('COPY_TRAINER_1')}
                  dataTestId="manager_schedule-managerscheduleshiftmodal-managersearchabledropdown-1"
                  value={String(field.value ?? '')}
                  onChange={(value) => field.onChange(String(value))}
                  options={trainers.map((tr) => ({ value: tr.trainerId, label: `${tr.trainerName} — ${tr.trainerRole}` }))}
                  placeholder={t('COPY_SELECT_TRAINER')}
                />
              )}
            />
            {errors.trainerId && <p id="managerscheduleshiftmodal-trainerId-error" role="alert" className="text-xs text-danger-text mt-1">{errors.trainerId.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-managerscheduleshiftmodal-field-2" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_DAY')}</label>
            <select
              id="manager-managerscheduleshiftmodal-field-2"
              data-testid="manager_schedule-manager-schedule-shift-modal-select-option-1"
              {...register('day')}
              className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-invalid={errors.day ? 'true' : undefined}
              aria-describedby={errors.day ? 'managerscheduleshiftmodal-day-error' : undefined}
            >
              {SHIFT_DAYS.map((day) => <option key={day} value={day} data-testid={`manager_schedule-managerscheduleshiftmodal-option-day-${day}`}>{day}</option>)}
            </select>
            {errors.day && <p id="managerscheduleshiftmodal-day-error" role="alert" className="text-xs text-danger-text mt-1">{errors.day.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="manager-managerscheduleshiftmodal-field-3" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_START_TIME')}</label>
              <select
                id="manager-managerscheduleshiftmodal-field-3"
                data-testid="manager_schedule-manager-schedule-shift-modal-select-option-2"
                {...register('startTime')}
                className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-invalid={errors.startTime ? 'true' : undefined}
                aria-describedby={errors.startTime ? 'managerscheduleshiftmodal-startTime-error' : undefined}
              >
                {TIME_OPTIONS.map((time) => <option key={time} value={time} data-testid={`manager_schedule-managerscheduleshiftmodal-option-start-${time}`}>{time}</option>)}
              </select>
              {errors.startTime && <p id="managerscheduleshiftmodal-startTime-error" role="alert" className="text-xs text-danger-text mt-1">{errors.startTime.message}</p>}
            </div>
            <div>
              <label htmlFor="manager-managerscheduleshiftmodal-field-4" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_END_TIME')}</label>
              <select
                id="manager-managerscheduleshiftmodal-field-4"
                data-testid="manager_schedule-manager-schedule-shift-modal-select-option-3"
                {...register('endTime')}
                className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-invalid={errors.endTime ? 'true' : undefined}
                aria-describedby={errors.endTime ? 'managerscheduleshiftmodal-endTime-error' : undefined}
              >
                {TIME_OPTIONS.map((time) => <option key={time} value={time} data-testid={`manager_schedule-managerscheduleshiftmodal-option-end-${time}`}>{time}</option>)}
              </select>
              {errors.endTime && <p id="managerscheduleshiftmodal-endTime-error" role="alert" className="text-xs text-danger-text mt-1">{errors.endTime.message}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="manager-managerscheduleshiftmodal-field-5" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_STATUS')}</label>
            <select
              id="manager-managerscheduleshiftmodal-field-5"
              data-testid="manager_schedule-manager-schedule-shift-modal-select-option-4"
              {...register('status')}
              className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {SHIFT_STATUS_OPTIONS.map((statusOption) => <option key={statusOption} value={statusOption} data-testid={`manager_schedule-managerscheduleshiftmodal-option-status-${statusOption}`}>{statusOption}</option>)}
            </select>
          </div>
          {currentStatus === 'Leave' && (
            <div>
              <span className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_SUBSTITUTE_TRAINER_OPTIONAL')}</span>
              <Controller
                control={control}
                name="substituteTrainerId"
                render={({ field }) => (
                  <ManagerSearchableDropdown
                    ariaLabel={t('TEXT_SUBSTITUTE_TRAINER_LABEL')}
                    dataTestId="manager_schedule-managerscheduleshiftmodal-substitute-dropdown"
                    value={String(field.value ?? '')}
                    onChange={(value) => field.onChange(String(value))}
                    options={trainers.filter((tr) => tr.trainerId !== currentTrainerId).map((tr) => ({ value: tr.trainerId, label: `${tr.trainerName} — ${tr.trainerRole}` }))}
                    placeholder={t('TEXT_SELECT_SUBSTITUTE_TRAINER')}
                  />
                )}
              />
              {errors.substituteTrainerId && <p id="managerscheduleshiftmodal-substituteTrainerId-error" role="alert" className="text-xs text-danger-text mt-1">{errors.substituteTrainerId.message}</p>}
            </div>
          )}
          <div>
            <label htmlFor="manager-managerscheduleshiftmodal-field-location" className="block text-sm font-medium text-text-secondary mb-1">{t('TEXT_SHIFT_LOCATION_OPTIONAL')}</label>
            <input
              id="manager-managerscheduleshiftmodal-field-location"
              data-testid="manager_schedule-manager-schedule-shift-modal-input-location"
              type="text"
              maxLength={120}
              {...register('location')}
              placeholder={t('TEXT_SHIFT_LOCATION_PLACEHOLDER')}
              aria-invalid={errors.location ? 'true' : undefined}
              aria-describedby={errors.location ? 'managerscheduleshiftmodal-location-error' : undefined}
              className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {errors.location && <p id="managerscheduleshiftmodal-location-error" role="alert" className="text-xs text-danger-text mt-1">{errors.location.message}</p>}
          </div>
          <div>
            <label htmlFor="manager-managerscheduleshiftmodal-field-6" className="block text-sm font-medium text-text-secondary mb-1">{t('COPY_NOTES')}</label>
            <input
              id="manager-managerscheduleshiftmodal-field-6"
              data-testid="manager_schedule-manager-schedule-shift-modal-input-value"
              type="text"
              maxLength={500}
              {...register('notes')}
              aria-invalid={errors.notes ? 'true' : undefined}
              aria-describedby={errors.notes ? 'managerscheduleshiftmodal-notes-error' : undefined}
              className="min-h-11 w-full bg-input border border-border-input rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {errors.notes && <p id="managerscheduleshiftmodal-notes-error" role="alert" className="text-xs text-danger-text mt-1">{errors.notes.message}</p>}
          </div>
          <div className="sticky bottom-0 bg-overlay border-t border-border pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3 shrink-0">
            <button
              data-testid="manager_schedule-manager-schedule-shift-modal-close-2"
              type="button"
              disabled={saving || isSubmitting}
              onClick={handleClose}
              className="min-h-11 px-4 py-2 text-sm font-medium text-text-secondary border border-border rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {t('COPY_CANCEL')}
            </button>
            <button
              data-testid="manager_schedule-manager-schedule-shift-modal-button-submit"
              type="submit"
              aria-busy={saving || isSubmitting}
              disabled={saving || isSubmitting}
              className="min-h-11 min-w-32 px-5 py-2 text-sm font-semibold bg-primary hover:bg-primary-hover text-on-primary rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 motion-safe:transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none"
            >
              {(saving || isSubmitting) && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{editShift ? t('COPY_SAVE_CHANGES') : t('COPY_ADD_SHIFT')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
