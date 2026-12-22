import { describe, expect, it } from 'vitest';
import { ManagerStaffPayrollAndAttendanceApi } from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.api';
import {
  isSameStaffDirectoryScope,
  ManagerStaffPayrollAndAttendanceQueryKeys,
} from '@/app/frontend_manager/manager_staff_hr/staff_directory/api/manager_staff_hr_staff_directory.query_keys';

describe('staff_directory API ownership', () => {
  it('exposes only the methods owned by this autonomous leaf', () => {
    expect(Object.keys(ManagerStaffPayrollAndAttendanceApi).sort()).toEqual(['createStaff', 'deleteStaff', 'fetchStaff', 'fetchStaffById', 'updateStaff']);
  });

  it('isolates staff directory cache keys by tenant, branch (defaulting to all), and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scopeA)).toEqual(['manager_hr', 'gym-a', 'all', 'mgr-1']);
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll({ tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toEqual(['manager_hr', 'gym-a', 'b2', 'mgr-1']);
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.staff({ search: '', role: 'All', page: 1 }, scopeA)).not.toEqual(
      ManagerStaffPayrollAndAttendanceQueryKeys.staff({ search: '', role: 'All', page: 1 }, scopeB),
    );
    expect(isSameStaffDirectoryScope({ tenantId: 'gym-a', branchId: null, userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'all', userId: 'mgr-1' })).toBe(true);
    expect(isSameStaffDirectoryScope({ tenantId: 'gym-a', branchId: 'b1', userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toBe(false);
  });
});
