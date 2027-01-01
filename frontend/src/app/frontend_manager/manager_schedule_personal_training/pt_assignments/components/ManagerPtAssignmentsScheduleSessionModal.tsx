// RESPONSIBILITY: Renders the Schedule PT Session dialog with React Hook Form + Zod validation; mutation remains in module-owned hooks.
'use client';

import { useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dumbbell, Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import { managerPtScheduleSessionSchema, type ManagerPtScheduleSessionFormValues } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/schemas/manager_pt_assignments_assignment.schemas';
import type { PtAssignment } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';

interface Props {
  open: boolean;
  assignments: PtAssignment[];
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: ManagerPtScheduleSessionFormValues) => Promise<void>;
}

const SCHEDULE_FIELD_SELECTORS: Array<{ field: keyof ManagerPtScheduleSessionFormValues; id: string }> = [
  { field: 'assignmentId', id: 'pt-session-assignment' },
  { field: 'sessionDate', id: 'pt-session-date' },
  { field: 'sessionTime', id: 'pt-session-time' },
  { field: 'durationMinutes', id: 'pt-session-duration' },
  { field: 'location', id: 'pt-session-location' },
  { field: 'trainerNotes', id: 'pt-session-notes' },
];

function focusFirstInvalidScheduleField(fieldErrors: FieldErrors<ManagerPtScheduleSessionFormValues>): void {
  if (typeof document === 'undefined') return;
  for (const item of SCHEDULE_FIELD_SELECTORS) {
    if (!fieldErrors[item.field]) continue;
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView?.({ block: 'center' });
      el.focus?.();
    }
    break;
  }
}

/** @description Modal dialog for scheduling a personal training session against an active PT assignment. */
export default function ManagerPtAssignmentsScheduleSessionModal({ open, assignments, saving, onClose, onSubmit }: Props) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const dialogRef = useRef<HTMLDivElement>(null);

  const activeAssignments = assignments.filter((a) => a.completedSessions < a.totalSessions);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ManagerPtScheduleSessionFormValues>({
    resolver: zodResolver(managerPtScheduleSessionSchema),
    defaultValues: {
      assignmentId: activeAssignments[0]?.id || '',
      sessionDate: new Date().toISOString().slice(0, 10),
      sessionTime: '10:00',
      durationMinutes: 60,
      location: 'Main Gym Floor',
      trainerNotes: '',
    },
  });

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(open && isDirty);
  const handleClose = () => { if (saving) return; void confirmAndClose(onClose); };
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: open, onClose: handleClose });

  const currentAssignmentId = useWatch({ control, name: 'assignmentId' });
  useEffect(() => {
    if (open && !currentAssignmentId && activeAssignments[0]?.id) {
      setValue('assignmentId', activeAssignments[0].id);
    }
  }, [open, currentAssignmentId, activeAssignments, setValue]);

  if (!open) return null;

  const handleFormSubmit = async (data: ManagerPtScheduleSessionFormValues) => {
    await onSubmit(data);
    reset();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto" role="presentation">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="schedule-pt-session-title"
        data-testid="manager_pt-schedule-session-dialog"
        className="my-auto flex max-h-dialog-desktop w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog"
      >
        <div className="flex items-center justify-between border-b border-border p-6 pb-4 shrink-0 bg-overlay">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary-subtle text-primary-text">
              <Dumbbell size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="schedule-pt-session-title" className="text-lg font-bold text-text-primary">{t('TEXT_SCHEDULE_MODAL_TITLE')}</h2>
              <p className="text-xs text-text-secondary">{t('TEXT_SCHEDULE_MODAL_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label={t('TEXT_CLOSE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit(handleFormSubmit, focusFirstInvalidScheduleField)} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 pt-4 custom-scrollbar">
          <p role="note" className="rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text">
            {t('TEXT_SESSION_SCHEDULE_LOCAL_NOTE')}
          </p>
          <div>
            <label htmlFor="pt-session-assignment" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {t('TEXT_SELECT_CLIENT_PACKAGE')}
            </label>
            <select
              id="pt-session-assignment"
              {...register('assignmentId')}
              aria-invalid={errors.assignmentId ? 'true' : undefined}
              aria-describedby={errors.assignmentId ? 'pt-session-assignment-error' : undefined}
              data-testid="manager_pt-schedule-select-assignment"
              className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {activeAssignments.length === 0 ? (
                <option value="" disabled>
                  {t('TEXT_NO_ACTIVE_PT_FOR_BOOKING')}
                </option>
              ) : (
                activeAssignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.memberName} — {t('COPY_TRAINER_1')} {a.trainerName} ({a.completedSessions}/{a.totalSessions})
                  </option>
                ))
              )}
            </select>
            {errors.assignmentId && <p id="pt-session-assignment-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.assignmentId.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pt-session-date" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_SCHEDULE_DATE_LABEL')}
              </label>
              <input
                id="pt-session-date"
                type="date"
                {...register('sessionDate')}
                aria-invalid={errors.sessionDate ? 'true' : undefined}
                aria-describedby={errors.sessionDate ? 'pt-session-date-error' : undefined}
                data-testid="manager_pt-schedule-input-date"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.sessionDate && <p id="pt-session-date-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.sessionDate.message}</p>}
            </div>

            <div>
              <label htmlFor="pt-session-time" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_SCHEDULE_TIME_LABEL')}
              </label>
              <input
                id="pt-session-time"
                type="time"
                {...register('sessionTime')}
                aria-invalid={errors.sessionTime ? 'true' : undefined}
                aria-describedby={errors.sessionTime ? 'pt-session-time-error' : undefined}
                data-testid="manager_pt-schedule-input-time"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.sessionTime && <p id="pt-session-time-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.sessionTime.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pt-session-duration" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_SCHEDULE_DURATION_LABEL')}
              </label>
              <input
                id="pt-session-duration"
                type="number"
                min={15}
                max={180}
                step={15}
                {...register('durationMinutes', { valueAsNumber: true })}
                aria-invalid={errors.durationMinutes ? 'true' : undefined}
                aria-describedby={errors.durationMinutes ? 'pt-session-duration-error' : undefined}
                data-testid="manager_pt-schedule-input-duration"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.durationMinutes && <p id="pt-session-duration-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.durationMinutes.message}</p>}
            </div>

            <div>
              <label htmlFor="pt-session-location" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                {t('TEXT_SCHEDULE_LOCATION_LABEL')}
              </label>
              <input
                id="pt-session-location"
                type="text"
                maxLength={120}
                placeholder={t('TEXT_SCHEDULE_LOCATION_PLACEHOLDER')}
                {...register('location')}
                aria-invalid={errors.location ? 'true' : undefined}
                aria-describedby={errors.location ? 'pt-session-location-error' : undefined}
                data-testid="manager_pt-schedule-input-location"
                className="min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              {errors.location && <p id="pt-session-location-error" role="alert" className="mt-1 text-xs text-danger-text">{errors.location.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="pt-session-notes" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {t('TEXT_SCHEDULE_NOTES_LABEL')}
            </label>
            <textarea
              id="pt-session-notes"
              rows={2}
              maxLength={500}
              placeholder={t('TEXT_SCHEDULE_NOTES_PLACEHOLDER')}
              {...register('trainerNotes')}
              data-testid="manager_pt-schedule-input-notes"
              className="w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="sticky bottom-0 bg-overlay flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-border pt-4 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="min-h-11 px-4 py-2 rounded-lg border border-border text-sm font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('COPY_CANCEL')}
            </button>
            <button
              type="submit"
              aria-busy={saving}
              disabled={saving}
              data-testid="manager_pt-schedule-button-submit"
              className="min-h-11 flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-primary text-sm font-bold text-on-primary hover:bg-primary-hover cursor-pointer motion-safe:transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {saving && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
              <span>{t('TEXT_CONFIRM_BOOKING')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
