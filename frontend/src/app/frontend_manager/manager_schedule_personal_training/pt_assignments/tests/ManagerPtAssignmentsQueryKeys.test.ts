import { describe, expect, it } from 'vitest';

import {
  isSamePtScope,
  ManagerPtAssignmentsQueryKeys,
} from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';

describe('manager_pt query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerPtAssignmentsQueryKeys.all).toEqual(['manager_pt']);
  });

  it('includes tenant, branch (defaulting to all), and user segments in scopedAll', () => {
    expect(ManagerPtAssignmentsQueryKeys.scopedAll({ tenantId: 't1', userId: 'u1' })).toEqual(['manager_pt', 't1', 'all', 'u1']);
    expect(ManagerPtAssignmentsQueryKeys.scopedAll({ tenantId: 't1', branchId: 'b2', userId: 'u1' })).toEqual(['manager_pt', 't1', 'b2', 'u1']);
  });

  it('compares tenant/branch/user scopes accurately via isSamePtScope', () => {
    expect(isSamePtScope({ tenantId: 't1', branchId: null, userId: 'u1' }, { tenantId: 't1', branchId: 'all', userId: 'u1' })).toBe(true);
    expect(isSamePtScope({ tenantId: 't1', branchId: 'b1', userId: 'u1' }, { tenantId: 't1', branchId: 'b2', userId: 'u1' })).toBe(false);
    expect(isSamePtScope({ tenantId: 't1', userId: 'u1' }, { tenantId: 't2', userId: 'u1' })).toBe(false);
    expect(isSamePtScope(null, { tenantId: 't1', userId: 'u1' })).toBe(false);
  });
});
