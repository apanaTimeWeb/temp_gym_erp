// RESPONSIBILITY: Behavioral unit tests for library-diet-plans CRUD, 409 duplicate/in-use, 400 check violation, deletion-request clearing & cache bump.
import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  DietPlanDuplicateTitleException,
  DietPlanInUseException,
  DietPlanInvalidIdException,
  DietPlanInvalidValueException,
  DietPlanNotFoundException,
  DietPlanQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-exceptions/manager-library-diet-plans.exceptions';
import { createLibraryDietPlansHarness } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-tests/harness/library-diet-plans.harness';
import {
  buildSeededDietPlanEntity,
  HARNESS_ACTOR_ID,
  HARNESS_DIET_PLAN_ID,
  HARNESS_GYM_ID,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-tests/harness/library-diet-plans.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = { userId: HARNESS_ACTOR_ID, role: UserRole.MANAGER, deviceSessionId: '88888888-8888-4888-8888-888888888888', permVersion: 1 };
const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerLibraryDietPlans', () => {
  it('lists diet plans wrapped in { dietPlans, total } and surfaces DB errors as 500', async () => {
    const h = await createLibraryDietPlansHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({ entities: [buildSeededDietPlanEntity()], total: 1 });
    const res = await h.queryService.findAllDietPlans({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ gymId: HARNESS_GYM_ID }));
    expect(res.data.dietPlans[0]?.name).toBe('Lean Weight Loss');

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG timeout'));
    await expect(h.queryService.findAllDietPlans({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(DietPlanQueryFailedException);
  });

  it('rejects malformed UUID (400) and missing diet plan (404)', async () => {
    const h = await createLibraryDietPlansHarness();
    await expect(h.queryService.findDietPlanByIdOrThrow('bad')).rejects.toThrow(DietPlanInvalidIdException);
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.findDietPlanByIdOrThrow(HARNESS_DIET_PLAN_ID)).rejects.toThrow(DietPlanNotFoundException);
  });

  it('creates, updates (clearing deletionReason on reject), guards active assignments & maps 23505/23514', async () => {
    const h = await createLibraryDietPlansHarness();
    h.writeRepo.insertDietPlan.mockRejectedValueOnce({ code: '23505' });
    await expect(
      h.orchestrator.createDietPlan(ACTOR, { name: 'Lean Weight Loss', goal: 'Weight Loss' }, IDEM_KEY),
    ).rejects.toThrow(DietPlanDuplicateTitleException);

    h.writeRepo.insertDietPlan.mockRejectedValueOnce({ driverError: { code: '23514' } });
    await expect(
      h.orchestrator.createDietPlan(ACTOR, { name: 'Zero Cal Plan', goal: 'Weight Loss', calories: 1 }, IDEM_KEY),
    ).rejects.toThrow(DietPlanInvalidValueException);

    h.writeRepo.insertDietPlan.mockResolvedValueOnce(HARNESS_DIET_PLAN_ID);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededDietPlanEntity());
    const created = await h.orchestrator.createDietPlan(
      ACTOR,
      { name: 'Lean Weight Loss', goal: 'Weight Loss', calories: 1600, protein: 120, carbs: 150, fats: 45, meals: ['  Oats  ', { time: '1 PM', name: 'Chicken Rice', calories: 0 }] },
      IDEM_KEY,
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.insertDietPlan).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ planJson: { meals: ['Oats', { time: '1 PM', name: 'Chicken Rice', calories: 0 }] } }),
    );

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededDietPlanEntity({ deletionRequested: true, deletionReason: 'Old plan' }));
    h.writeRepo.updateDietPlanById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededDietPlanEntity({ deletionRequested: false, deletionReason: null }));
    const updated = await h.orchestrator.updateDietPlan(ACTOR, HARNESS_DIET_PLAN_ID, { deletionRequested: false }, IDEM_KEY);
    expect(h.writeRepo.updateDietPlanById).toHaveBeenCalledWith(
      expect.anything(),
      HARNESS_GYM_ID,
      HARNESS_DIET_PLAN_ID,
      expect.objectContaining({ deletionRequested: false, deletionReason: null }),
    );
    expect(updated.body.data.deletionRequested).toBe(false);
    expect(updated.body.data).not.toHaveProperty('deletionReason');

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededDietPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(3);
    await expect(h.orchestrator.deleteDietPlan(ACTOR, HARNESS_DIET_PLAN_ID, IDEM_KEY)).rejects.toThrow(DietPlanInUseException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededDietPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(0);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const deleted = await h.orchestrator.deleteDietPlan(ACTOR, HARNESS_DIET_PLAN_ID, IDEM_KEY);
    expect(deleted.body.data).toEqual({ id: HARNESS_DIET_PLAN_ID });
    expect(h.redisCache.set).toHaveBeenCalledTimes(3);
  });

  it('returns 404 on 0-row update/delete and skips cache bump when transaction fails', async () => {
    const h = await createLibraryDietPlansHarness();
    h.writeRepo.insertDietPlan.mockRejectedValueOnce(new Error('DB write failed'));
    await expect(h.orchestrator.createDietPlan(ACTOR, { name: 'Rollback Plan', goal: 'Maintenance' }, IDEM_KEY)).rejects.toThrow();
    expect(h.redisCache.set).not.toHaveBeenCalled();

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededDietPlanEntity());
    h.writeRepo.updateDietPlanById.mockResolvedValueOnce(0);
    await expect(h.orchestrator.updateDietPlan(ACTOR, HARNESS_DIET_PLAN_ID, { isActive: false }, IDEM_KEY)).rejects.toThrow(DietPlanNotFoundException);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(buildSeededDietPlanEntity());
    h.readRepo.countActiveAssignments.mockResolvedValueOnce(0);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(0);
    await expect(h.orchestrator.deleteDietPlan(ACTOR, HARNESS_DIET_PLAN_ID, IDEM_KEY)).rejects.toThrow(DietPlanNotFoundException);
    expect(h.redisCache.set).not.toHaveBeenCalled();
  });
});
