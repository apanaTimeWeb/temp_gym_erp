import { beforeEach, describe, expect, it } from 'vitest';
import { useAdminAttendanceReportsToastStore } from '@/app/frontend_admin/admin_attendance/attendance_reports/state/useAdminAttendanceReportsToastStore';

/** Reports toast IDs are event identities; localized message text is never used as an implicit ID. */
describe('AdminAttendanceReports toast identity', () => {
  beforeEach(() => useAdminAttendanceReportsToastStore.setState({ toast: null }));

  it('rejects an empty runtime ID rather than falling back to message content', () => {
    useAdminAttendanceReportsToastStore.getState().showToast('message', 'error', '');
    expect(useAdminAttendanceReportsToastStore.getState().toast).toBeNull();
  });

  it('deduplicates a repeated event ID and allows a distinct event', () => {
    const state = useAdminAttendanceReportsToastStore.getState();
    state.showToast('Failed to export', 'error', 'reports-export-failed');
    const first = useAdminAttendanceReportsToastStore.getState().toast;
    state.showToast('Different translated message', 'error', 'reports-export-failed');
    expect(useAdminAttendanceReportsToastStore.getState().toast).toBe(first);
    state.showToast('Export complete', 'success', 'reports-export-success');
    expect(useAdminAttendanceReportsToastStore.getState().toast).toMatchObject({ id: 'reports-export-success', type: 'success' });
  });
});
