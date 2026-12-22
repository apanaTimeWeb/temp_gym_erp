// DATA FLOW: Modal form state → RHF v7 + Zod → useManagerAttendanceTrackingLogic.markAttendance → safe error handling & focus management.
'use client';
import { useEffect } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { useForm, useWatch } from 'react-hook-form';
import type { FieldErrors } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalUnsavedChangesGuard';
import { EMPTY_ATTENDANCE_FORM } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_form_defaults.constants';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import { managerAttendanceFormSchema } from '@/app/frontend_manager/manager_attendance/attendance_tracking/schemas/manager_attendance_tracking_form.schemas';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';

const FIELD_FOCUS_ORDER: Array<{ key: keyof AttendanceFormValues; selector: string }> = [
  { key: 'memberId', selector: '[data-testid="manager_attendance-managerattendancemodal-managersearchabledropdown-1"]' },
  { key: 'staffId', selector: '[data-testid="manager_attendance-managerattendancemodal-managersearchabledropdown-2"]' },
  { key: 'status', selector: '[data-testid="manager_attendance-attendance-modal-input-radio-select-3"]' },
  { key: 'date', selector: '#manager-managerattendancemodal-field-1' },
  { key: 'endDate', selector: '#manager-managerattendancemodal-field-2' },
  { key: 'checkIn', selector: '#manager-managerattendancemodal-field-3' },
];

function focusFirstInvalidField(fieldErrors: FieldErrors<AttendanceFormValues>): void {
  const target = FIELD_FOCUS_ORDER.find(({ key }) => Boolean(fieldErrors[key]));
  if (!target) return;
  const element = document.querySelector<HTMLElement>(target.selector);
  if (!element) return;
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  element.focus();
}

export function useManagerAttendanceTrackingForm() {
  const logic = useManagerAttendanceTrackingLogic();
  const form = useForm<AttendanceFormValues>({
    resolver: zodResolver(managerAttendanceFormSchema),
    defaultValues: EMPTY_ATTENDANCE_FORM,
  });
  const { showModal, tab } = logic;

  // EFFECT: Resets form to clean date-initialized defaults each time the modal opens.
  useEffect(() => {
    if (!showModal) return;
    form.reset({
      ...EMPTY_ATTENDANCE_FORM,
      date: format(new Date(), 'yyyy-MM-dd'),
      type: tab === 'Staff Attendance' || tab === 'Trainer Attendance' ? 'STAFF' : 'MEMBER',
    });
  }, [form, showModal, tab]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showModal && form.formState.isDirty);
  const handleClose = () => {
    void confirmAndClose(() => logic.setShowModal(false));
  };

  const submit = form.handleSubmit(
    async (values) => {
      try {
        await logic.markAttendance(values);
      } catch {
        // Error feedback is already emitted via mutation onError toast; swallow to prevent unhandled rejection.
      }
    },
    (fieldErrors) => {
      focusFirstInvalidField(fieldErrors);
    },
  );

  const watchType = useWatch({ control: form.control, name: 'type' });
  const watchStatus = useWatch({ control: form.control, name: 'status' });
  const todayDate = format(new Date(), 'yyyy-MM-dd');

  return { ...logic, form, handleClose, submit, watchType, watchStatus, todayDate };
}
