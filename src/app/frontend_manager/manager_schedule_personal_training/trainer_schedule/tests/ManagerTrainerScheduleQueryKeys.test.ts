import { describe, expect, it } from 'vitest';

import {
  isSameScheduleScope,
  ManagerTrainerScheduleQueryKeys,
} from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';

describe('manager_schedule query-key namespace', () => {
  it('uses a stable, feature-specific root for every cache entry', () => {
    expect(ManagerTrainerScheduleQueryKeys.all).toEqual(['manager_schedule']);
  });

  it('includes tenant, branch (defaulting to all), and user segments in scopedAll', () => {
    expect(ManagerTrainerScheduleQueryKeys.scopedAll({ tenantId: 't1', userId: 'u1' })).toEqual(['manager_schedule', 't1', 'all', 'u1']);
    expect(ManagerTrainerScheduleQueryKeys.scopedAll({ tenantId: 't1', branchId: 'b2', userId: 'u1' })).toEqual(['manager_schedule', 't1', 'b2', 'u1']);
  });

  it('compares tenant/branch/user scopes accurately via isSameScheduleScope', () => {
    expect(isSameScheduleScope({ tenantId: 't1', branchId: null, userId: 'u1' }, { tenantId: 't1', branchId: 'all', userId: 'u1' })).toBe(true);
    expect(isSameScheduleScope({ tenantId: 't1', branchId: 'b1', userId: 'u1' }, { tenantId: 't1', branchId: 'b2', userId: 'u1' })).toBe(false);
    expect(isSameScheduleScope({ tenantId: 't1', userId: 'u1' }, { tenantId: 't2', userId: 'u1' })).toBe(false);
    expect(isSameScheduleScope(null, { tenantId: 't1', userId: 'u1' })).toBe(false);
  });
});
