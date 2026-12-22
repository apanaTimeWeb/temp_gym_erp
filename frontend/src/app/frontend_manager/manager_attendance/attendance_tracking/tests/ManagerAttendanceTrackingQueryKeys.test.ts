import { describe, expect, it } from 'vitest';

import { ManagerAttendanceTrackingQueryKeys } from '@/app/frontend_manager/manager_attendance/attendance_tracking/api/manager_attendance_tracking.query_keys';

describe('manager_attendance query-key namespace', () => {
  it('uses a stable, feature-specific root and isolates tenant/branch/user scopes', () => {
    expect(ManagerAttendanceTrackingQueryKeys.all).toEqual(['manager_attendance']);
    const scopeA = { tenantId: 'tenant-a', branchId: 'branch-1', userId: 'user-1' };
    const scopeB = { tenantId: 'tenant-b', branchId: 'branch-1', userId: 'user-2' };
    expect(ManagerAttendanceTrackingQueryKeys.scopedAll(scopeA)).not.toEqual(
      ManagerAttendanceTrackingQueryKeys.scopedAll(scopeB),
    );
    expect(ManagerAttendanceTrackingQueryKeys.todayStats(scopeA, 'last_month')).toEqual([
      'manager_attendance',
      { tenantId: 'tenant-a', branchId: 'branch-1', userId: 'user-1' },
      'todayStats',
      'last_month',
    ]);
  });
});
