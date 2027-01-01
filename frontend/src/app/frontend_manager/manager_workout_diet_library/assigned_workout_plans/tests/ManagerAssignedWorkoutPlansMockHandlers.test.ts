// RESPONSIBILITY: Regression tests for assigned_workout_plans MSW search/meta/clone parity & API query hygiene.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.api';
import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/config/manager_workout_diet_library_assigned_workout_plans.url_config';
import {
  managerWorkoutHandlers,
  resetManagerAssignedWorkoutPlansMockState,
} from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/mocks/handlers/ManagerAssignedWorkoutPlansMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerWorkoutHandlers);
  resetManagerAssignedWorkoutPlansMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerAssignedWorkoutPlans MSW & API contract', () => {
  it('filters assignments by search and returns totalPages=0 with canonical meta when empty', async () => {
    const empty = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.ASSIGNMENTS)}?search=ZZZ_NO_MATCH_999`);
    expect(empty.status).toBe(200);
    const json = (await empty.json()) as { data: unknown[]; meta: { total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean } };
    expect(json.data).toEqual([]);
    expect(json.meta).toMatchObject({ total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false });
  });

  it('clones returned assignments so caller mutations cannot corrupt mock state', async () => {
    const first = await ManagerWorkoutPlansApi.fetchAssignments();
    expect(first.success).toBe(true);
    if (first.success && first.data.length > 0) {
      first.data[0]!.memberName = 'MUTATED';
      const second = await ManagerWorkoutPlansApi.fetchAssignments();
      expect(second.success && second.data[0]?.memberName).not.toBe('MUTATED');
    }
  });
});
