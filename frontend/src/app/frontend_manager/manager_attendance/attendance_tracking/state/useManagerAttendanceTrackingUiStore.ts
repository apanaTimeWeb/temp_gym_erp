// DATA FLOW: Manager attendance UI components → useManagerAttendanceTrackingUiStore → transient modal/calendar/toast UI state.
'use client';
import { create } from 'zustand';

import type { ManagerToastType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/ManagerAttendanceTrackingLocalToastTypes';
import { EMPTY_ATTENDANCE_FORM } from '@/app/frontend_manager/manager_attendance/attendance_tracking/constants/manager_attendance_tracking_form_defaults.constants';
import type { AttendanceTab, ManagerAttendanceTrackingPersonType } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking.types';
import type { AttendanceFormValues } from '@/app/frontend_manager/manager_attendance/attendance_tracking/types/manager_attendance_tracking_form.types';

type CalendarUser = { id: string; name: string; type: ManagerAttendanceTrackingPersonType } | null;

interface ManagerAttendanceTrackingUiState {
  toast: { message: string; type: ManagerToastType } | null;
  saving: boolean;
  showModal: boolean;
  calendarUser: CalendarUser;
  form: AttendanceFormValues;
  setToast: (toast: { message: string; type: ManagerToastType } | null) => void;
  setSaving: (saving: boolean) => void;
  setShowModal: (show: boolean) => void;
  setCalendarUser: (user: CalendarUser) => void;
  setForm: (form: AttendanceFormValues | ((previous: AttendanceFormValues) => AttendanceFormValues)) => void;
  showToast: (message: string, type: ManagerToastType) => void;
  hideToast: () => void;
  resetForAdd: () => void;
}

/**
 * @description Holds transient client-only UI state for attendance modals, calendar dialog, and local toast notifications.
 * @dependencies Uses EMPTY_ATTENDANCE_FORM defaults and local toast/form types; stores ZERO server/API records.
 * @edge-case Reset helper restores clean empty form defaults without mutating cached server state.
 */
export const useManagerAttendanceTrackingUiStore = create<ManagerAttendanceTrackingUiState>((set) => ({
  toast: null,
  saving: false,
  showModal: false,
  calendarUser: null,
  form: EMPTY_ATTENDANCE_FORM,
  setToast: (toast) => set({ toast }),
  setSaving: (saving) => set({ saving }),
  setShowModal: (showModal) => set({ showModal }),
  setCalendarUser: (calendarUser) => set({ calendarUser }),
  setForm: (form) => set((state) => ({ form: typeof form === 'function' ? form(state.form) : form })),
  showToast: (message, type) => set({ toast: { message, type } }),
  hideToast: () => set({ toast: null }),
  resetForAdd: () => set({ form: EMPTY_ATTENDANCE_FORM, calendarUser: null, showModal: true }),
}));

export type { AttendanceTab };
