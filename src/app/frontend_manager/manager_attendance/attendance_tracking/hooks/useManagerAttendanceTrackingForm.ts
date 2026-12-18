// DATA FLOW: Owning module inputs → this hook state/derived result → consuming module-owned components.
'use client';
import { useEffect, useMemo } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLocalUnsavedChangesGuard';

import { EMPTY_ATTENDANCE_FORM } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_form_defaults.constants';
import { useManagerAttendanceTrackingLogic } from '@/app/frontend_manager/manager_attendance/attendance_tracking/hooks/useManagerAttendanceTrackingLogic';
import { managerAttendanceFormSchema } from '@/app/frontend_manager/manager_attendance/attendance_tracking/schemas/manager_attendance_tracking_form.schemas';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';

export function useManagerAttendanceTrackingForm() {
  const logic = useManagerAttendanceTrackingLogic();
  const form = useForm<AttendanceFormValues>({ resolver: zodResolver(managerAttendanceFormSchema), defaultValues: EMPTY_ATTENDANCE_FORM });
  const { showModal, tab } = logic;

  // EFFECT: Resets form defaults when the modal opens.
  useEffect(() => {
    if (!showModal) return;
    const date = new Date();
    form.reset({
      ...EMPTY_ATTENDANCE_FORM,
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
      type: (tab === 'Staff Attendance' || tab === 'Trainer Attendance') ? 'STAFF' : 'MEMBER',
    });
  }, [form, showModal, tab]);

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(showModal && form.formState.isDirty);
  const handleClose = () => { void confirmAndClose(() => logic.setShowModal(false)); };
  const submit = form.handleSubmit(async (values) => logic.markAttendance(values));
  const watchType = useWatch({ control: form.control, name: 'type' });
  const watchStatus = useWatch({ control: form.control, name: 'status' });
  const todayDate = useMemo(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }, []);

  return { ...logic, form, handleClose, submit, watchType, watchStatus, todayDate };
}
