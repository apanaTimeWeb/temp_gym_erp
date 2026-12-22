import { describe, expect, it } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/hooks/useTrainerOperationsWeeklyAvailabilityScheduleQuery';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_weekly_availability/utils/TrainerOperationsWeeklyAvailabilityScheduleQueryKeys';

describe('useTrainerScheduleQuery', () => {
  it('exposes the module hook contract for co-located verification', () => {
    expect(moduleUnderTest.useTrainerScheduleQuery).toBeTypeOf('function');
  });

  it('produces deterministic tenant/branch/user scoped query keys', () => {
    expect(TRAINER_SCHEDULE_QUERY_KEYS.schedule()).toEqual([
      'trainer_schedule',
      { tenantId: 'no-tenant', branchId: 'all', userId: 'anon' },
      'schedule',
    ]);
    expect(TRAINER_SCHEDULE_QUERY_KEYS.schedule({ tenantId: 'gym-9', userId: 'trainer-7' })).toEqual([
      'trainer_schedule',
      { tenantId: 'gym-9', branchId: 'all', userId: 'trainer-7' },
      'schedule',
    ]);
  });
});
