import { describe, expect, it } from 'vitest';

import {
  isSamePayrollScope,
  ManagerStaffPayrollAndAttendanceQueryKeys,
} from '@/app/frontend_manager/manager_staff_hr/payroll_and_ledger/api/manager_staff_hr_payroll_and_ledger.query_keys';

describe('manager_hr query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.all).toEqual(['manager_hr']);
  });

  it('isolates payroll and ledger cache keys by tenant, branch (defaulting to all), and user scope', () => {
    const scopeA = { tenantId: 'gym-a', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', userId: 'mgr-2' };

    expect(ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll(scopeA)).toEqual(['manager_hr', 'gym-a', 'all', 'mgr-1']);
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.scopedAll({ tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toEqual(['manager_hr', 'gym-a', 'b2', 'mgr-1']);
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.payrolls(scopeA)).not.toEqual(
      ManagerStaffPayrollAndAttendanceQueryKeys.payrolls(scopeB),
    );
    expect(ManagerStaffPayrollAndAttendanceQueryKeys.ledger('staff-1', 'all', scopeA)).not.toEqual(
      ManagerStaffPayrollAndAttendanceQueryKeys.ledger('staff-1', 'all', scopeB),
    );
  });

  it('compares tenant/branch/user scopes accurately via isSamePayrollScope', () => {
    expect(isSamePayrollScope({ tenantId: 'gym-a', branchId: null, userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'all', userId: 'mgr-1' })).toBe(true);
    expect(isSamePayrollScope({ tenantId: 'gym-a', branchId: 'b1', userId: 'mgr-1' }, { tenantId: 'gym-a', branchId: 'b2', userId: 'mgr-1' })).toBe(false);
    expect(isSamePayrollScope(null, { tenantId: 'gym-a', userId: 'mgr-1' })).toBe(false);
  });
});
