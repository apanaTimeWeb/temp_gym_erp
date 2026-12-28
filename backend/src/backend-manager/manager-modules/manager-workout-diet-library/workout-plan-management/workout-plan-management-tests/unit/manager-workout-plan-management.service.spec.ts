// RESPONSIBILITY: Behavioral unit tests for workout-plan-management CRUD, 409 duplicate/in-use, structured days & cache bump (Rules 39, 41, 103, 106).
import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  WorkoutPlanDuplicateTitleException,
  WorkoutPlanInUseException,
  WorkoutPlanInvalidIdException,
  WorkoutPlanNotFoundException,
  WorkoutPlanQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-exceptions/manager-workout-plan-management.exceptions';
import { WorkoutPlanLevel } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';
import { createWorkoutPlanManagementHarness } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-tests/harness/workout-plan-management.harness';
import {
  buildSeededWorkoutPlanEntity,
  HARNESS_ACTOR_ID,
  HARNESS_GYM_ID,
  HARNESS_PLAN_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-tests/harness/workout-plan-management.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = { userId: HARNESS_ACTOR_ID, role: UserRole.MANAGER, deviceSessionId: '88888888-8888-4888-8888-888888888888', permVersion: 1 };
const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerWorkoutPlanManagement', () => {
  it('lists plans wrapped in { workouts, total } and surfaces DB errors as 500', async () => {
    const h = await createWorkoutPlanManagementHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ entities: [buildSeededWorkoutPlanEntity()], total: 1 });
    const res = await h.queryService.findAllWorkoutPlans({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ gymId: HARNESS_GYM_ID }));
    expect(res.data.workouts[0]?.name).toBe('Upper/Lower Split');

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG timeout'));
    await expect(h.queryService.findAllWorkoutPlans({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(WorkoutPlanQueryFailedException);
  });

  it('rejects malformed UUID (400) and missing plan (404)', async () => {
    const h = await createWorkoutPlanManagementHarness();
    await expect(h.queryService.findWorkoutPlanByIdOrThrow('bad')).rejects.toThrow(WorkoutPlanInvalidIdException);
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.findWorkoutPlanByIdOrThrow(HARNESS_PLAN_ID)).rejects.toThrow(WorkoutPlanNotFoundException);
  });

  it('creates (scalar & structured days), updates, guards active assignments on delete & maps 23505 to 409', async () => {
    const h = await createWorkoutPlanManagementHarness();
    h.writeRepo.insertPlan.mockRejectedValueOnce({ code: '23505' });
    await expect(
      h.orchestrator.createWorkoutPlan(
        ACTOR,
        { name: 'Upper/Lower Split', level: WorkoutPlanLevel.INTERMEDIATE, days: 4, exercises: 24, focus: 'Hypertrophy', duration: '8 weeks' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(WorkoutPlanDuplicateTitleException);

    h.writeRepo.insertPlan.mockResolvedValueOnce(HARNESS_PLAN_ID);
    const structuredDays = [{ day: 1, focus: 'Push', isRest: false, exercises: [{ name: 'Bench Press', sets: 4, reps: '8-10' }] }];
    h.readRepo.findById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity({ daysCount: 1, planJson: { days: structuredDays } }));
    const created = await h.orchestrator.createWorkoutPlan(
      ACTOR,
      { name: 'Upper/Lower Split', level: WorkoutPlanLevel.INTERMEDIATE, days: structuredDays, exercises: 1, focus: 'Hypertrophy', duration: '8 weeks', tags: [' push ', 'PUSH'] },
      IDEM_KEY,
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(created.body.data.days).toEqual(structuredDays);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity());
    h.writeRepo.updatePlanById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity({ level: WorkoutPlanLevel.ADVANCED }));
    const updated = await h.orchestrator.updateWorkoutPlan(ACTOR, HARNESS_PLAN_ID, { level: WorkoutPlanLevel.ADVANCED }, IDEM_KEY);
    expect(updated.body.data.level).toBe(WorkoutPlanLevel.ADVANCED);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(2);
    await expect(h.orchestrator.deleteWorkoutPlan(ACTOR, HARNESS_PLAN_ID, IDEM_KEY)).rejects.toThrow(WorkoutPlanInUseException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(0);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const deleted = await h.orchestrator.deleteWorkoutPlan(ACTOR, HARNESS_PLAN_ID, IDEM_KEY);
    expect(deleted.body.data).toEqual({ id: HARNESS_PLAN_ID });
    expect(h.redisCache.set).toHaveBeenCalledTimes(3);
  });

  it('returns 404 on 0-row update/delete and skips cache bump when transaction fails', async () => {
    const h = await createWorkoutPlanManagementHarness();
    h.writeRepo.insertPlan.mockRejectedValueOnce(new Error('DB write failed'));
    await expect(
      h.orchestrator.createWorkoutPlan(
        ACTOR,
        { name: 'Rollback Plan', level: WorkoutPlanLevel.BEGINNER, days: 3, exercises: 12, focus: 'Fat Loss', duration: '4 weeks' },
        IDEM_KEY,
      ),
    ).rejects.toThrow();
    expect(h.redisCache.set).not.toHaveBeenCalled();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity());
    h.writeRepo.updatePlanById.mockResolvedValueOnce(0);
    await expect(h.orchestrator.updateWorkoutPlan(ACTOR, HARNESS_PLAN_ID, { isActive: false }, IDEM_KEY)).rejects.toThrow(WorkoutPlanNotFoundException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededWorkoutPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(0);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(0);
    await expect(h.orchestrator.deleteWorkoutPlan(ACTOR, HARNESS_PLAN_ID, IDEM_KEY)).rejects.toThrow(WorkoutPlanNotFoundException);
    expect(h.redisCache.set).not.toHaveBeenCalled();
  });
});
