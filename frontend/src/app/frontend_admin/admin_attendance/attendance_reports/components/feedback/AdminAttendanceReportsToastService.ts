// RESPONSIBILITY: Provides a deduplicated non-React toast API wired to @/lib/toast wrapper (Rule 82) and module toast store.
// DATA FLOW: feature hook → adminToast → @/lib/toast host Toaster + useAdminAttendanceReportsToastStore.

import { toast } from '@/lib/toast';
import { useAdminAttendanceReportsToastStore } from '@/app/frontend_admin/admin_attendance/attendance_reports/state/useAdminAttendanceReportsToastStore';
import type { AdminToastType } from '@/app/frontend_admin/admin_attendance/attendance_reports/types/AdminAttendanceReportsToastTypes';

export const adminToast = {
  show(message: string, type: AdminToastType, id: string) {
    if (!id || !id.trim()) return;
    useAdminAttendanceReportsToastStore.getState().showToast(message, type, id);
    if (type === 'success') toast.success(message, { id });
    else if (type === 'error') toast.error(message, { id });
    else if (type === 'warning') toast.warning(message, { id });
    else toast.info(message, { id });
  },
  success(message: string, id: string) {
    this.show(message, 'success', id);
  },
  error(message: string, id: string) {
    this.show(message, 'error', id);
  },
  info(message: string, id: string) {
    this.show(message, 'info', id);
  },
  warning(message: string, id: string) {
    this.show(message, 'warning', id);
  },
};
