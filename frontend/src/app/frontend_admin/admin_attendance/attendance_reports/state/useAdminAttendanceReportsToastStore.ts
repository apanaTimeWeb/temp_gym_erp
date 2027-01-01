"use client";
// RESPONSIBILITY: Global store for Admin Toast notifications, enforcing deduplication via stable IDs.
// DATA FLOW: feature hook → useAdminAttendanceReportsToastStore → toast UI surface.

import { create } from 'zustand';
import type { ToastState } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsToastStoreTypes';

/** @description Enforces deterministic toast IDs and prevents duplicate stacking on repeated errors. */
export const useAdminAttendanceReportsToastStore = create<ToastState>((set) => ({
  toast: null,
  showToast: (message, type, id) =>
    set((state) => {
      if (!id || !id.trim()) return state;
      if (state.toast?.id === id) return state;
      return { toast: { id, message, type } };
    }),
  hideToast: (id) => set((state) => (state.toast && (!id || state.toast.id === id) ? { toast: null } : state)),
}));
