// DATA FLOW: Modal UI state → RHF/Zod shift draft → saveShift mutation callback → UI close/reset.
'use client';

import { useCallback, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, type FieldErrors } from 'react-hook-form';

import { EMPTY_SHIFT_FORM } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_form_defaults.constants';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLocalUnsavedChangesGuard';
import { useManagerTrainerScheduleLogic } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLogic';
import { managerScheduleShiftFormSchema } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/schemas/manager_trainer_schedule_shift_form.schemas';
import type { CreateShiftDto } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';
import type { ShiftFormValues } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule_shift_form.types';
import { getManagerTrainerScheduleErrorMessage } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleErrorToast';

const SHIFT_FIELD_TARGETS: Array<{ field: keyof ShiftFormValues; selector: string }> = [
  { field: 'trainerId', selector: '[data-testid="manager_schedule-managerscheduleshiftmodal-managersearchabledropdown-1"]' },
  { field: 'day', selector: '#manager-managerscheduleshiftmodal-field-2' },
  { field: 'startTime', selector: '#manager-managerscheduleshiftmodal-field-3' },
  { field: 'endTime', selector: '#manager-managerscheduleshiftmodal-field-4' },
  { field: 'status', selector: '#manager-managerscheduleshiftmodal-field-5' },
  { field: 'location', selector: '#manager-managerscheduleshiftmodal-field-location' },
  { field: 'notes', selector: '#manager-managerscheduleshiftmodal-field-6' },
];

function focusFirstInvalidShiftField(fieldErrors: FieldErrors<ShiftFormValues>): void {
  if (typeof document === 'undefined') return;
  for (const target of SHIFT_FIELD_TARGETS) {
    if (!fieldErrors[target.field]) continue;
    const element = document.querySelector<HTMLElement>(target.selector);
    if (element) {
      element.scrollIntoView?.({ block: 'center' });
      element.focus?.();
    }
    break;
  }
}

/**
 * @description Coordinates shift modal RHF+Zod form lifecycle, invalid-field focus, dirty exit guard, and safe root error display.
 * @dependencies Uses local unsaved changes guard, schedule logic hook, Zod schema, and local error helper.
 * @edge-case Preserves draft inputs when server submission fails and focuses the topmost invalid control on client validation failure.
 */
export function useManagerTrainerScheduleShiftForm() {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const { shiftModal, closeShiftModal, saving, saveShift, trainers } = useManagerTrainerScheduleLogic();
  const form = useForm<ShiftFormValues>({ resolver: zodResolver(managerScheduleShiftFormSchema), defaultValues: EMPTY_SHIFT_FORM });

  // EFFECT: Syncs modal draft fields with the selected shift or default trainer when modal opens.
  useEffect(() => {
    if (shiftModal.open) {
      form.reset(
        shiftModal.editShift
          ? {
              trainerId: shiftModal.editShift.trainerId,
              day: shiftModal.editShift.day,
              startTime: shiftModal.editShift.startTime,
              endTime: shiftModal.editShift.endTime,
              status: shiftModal.editShift.status,
              notes: shiftModal.editShift.notes ?? '',
              location: shiftModal.editShift.location ?? '',
              substituteTrainerId: shiftModal.editShift.substituteTrainerId ?? '',
            }
          : { ...EMPTY_SHIFT_FORM, trainerId: shiftModal.trainerId ?? '' },
      );
    }
  }, [form, shiftModal.open, shiftModal.editShift, shiftModal.trainerId]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(shiftModal.open && form.formState.isDirty);
  const isSubmitting = form.formState.isSubmitting;
  const handleClose = useCallback(() => {
    if (saving || isSubmitting) return;
    void confirmAndClose(closeShiftModal);
  }, [closeShiftModal, confirmAndClose, isSubmitting, saving]);

  const submit = form.handleSubmit(
    async (data) => {
      try {
        const trimmedSub = data.substituteTrainerId?.trim() ?? '';
        const trimmedLocation = data.location?.trim() ?? '';
        const trimmedNotes = data.notes?.trim() ?? '';
        const payload: CreateShiftDto = {
          trainerId: data.trainerId.trim(),
          day: data.day as CreateShiftDto['day'],
          startTime: data.startTime.trim(),
          endTime: data.endTime.trim(),
          status: data.status as CreateShiftDto['status'],
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
          ...(trimmedLocation ? { location: trimmedLocation } : {}),
          ...(data.status === 'Leave' && trimmedSub ? { substituteTrainerId: trimmedSub } : {}),
        };
        await saveShift(payload);
        form.reset(data);
      } catch (error) {
        form.setError('root', { message: getManagerTrainerScheduleErrorMessage(error, t('TEXT_GENERIC_ERROR')) });
      }
    },
    (fieldErrors) => {
      focusFirstInvalidShiftField(fieldErrors);
    },
  );

  return { open: shiftModal.open, editShift: shiftModal.editShift, saving, trainers, form, submit, handleClose };
}
