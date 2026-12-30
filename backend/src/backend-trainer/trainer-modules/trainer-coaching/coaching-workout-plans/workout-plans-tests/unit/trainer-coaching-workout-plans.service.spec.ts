// RESPONSIBILITY: Unit tests covering workout plan queries, CRUD, batch assign ownership, validation, soft-delete, and idempotency (Rules 27, 103).
// FLOW: Jest -> createWorkoutPlansHarness() -> QueryService / OrchestratorService.

import { HttpStatus } from '@nestjs/common';

import {
  TrainerWorkoutPlanDuplicateTitleException,
  TrainerWorkoutPlanExercisesRequiredException,
  TrainerWorkoutPlanInactiveException,
  TrainerWorkoutPlanInvalidDateRangeException,
  TrainerWorkoutPlanMemberNotAssignedException,
  TrainerWorkoutPlanNotFoundException,
  TrainerWorkoutPlanStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import { TrainerWorkoutPlanOrchestratorService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-orchestrator.service';
import { TrainerWorkoutPlanQueryService } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-services/trainer-coaching-workout-plans-query.service';
import { createWorkoutPlansHarness } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-tests/harness/coaching-workout-plans.harness';
import {
  buildSeedWorkoutPlanRows,
  HARNESS_WORKOUT_MEMBER_ID,
  HARNESS_WORKOUT_PLAN_ID,
  HARNESS_WORKOUT_STAFF_ID,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-tests/harness/coaching-workout-plans.seed';

describe('TrainerWorkoutPlan Services', () => {
  it('lists paginated workout plans with FE-parity fields and PaginationMeta', async () => {
    const h = await createWorkoutPlansHarness();
    const rows = buildSeedWorkoutPlanRows();
    h.readRepo.findPlans.mockResolvedValue({ rows, total: 1 });
    const service = h.moduleRef.get(TrainerWorkoutPlanQueryService);

    const res = await service.listPlans({ page: 1, limit: 10, category: 'All', sortBy: 'name', sortDirection: 'asc' });

    expect(res.data.workouts).toHaveLength(1);
    expect(res.data.workouts[0]?.name).toBe('Full Body Fundamentals');
    expect(res.data.workouts[0]?.level).toBe('Beginner');
    expect(res.meta.total).toBe(1);
    expect(res.meta.totalPages).toBe(1);
  });

  it('lists trainer-assigned members or throws 403 when staff link is absent', async () => {
    const h = await createWorkoutPlansHarness();
    const service = h.moduleRef.get(TrainerWorkoutPlanQueryService);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce(null);
    await expect(service.listAssignedMembers(h.actor)).rejects.toThrow(TrainerWorkoutPlanStaffMissingException);

    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({
      id: HARNESS_WORKOUT_STAFF_ID,
      full_name: 'Coach Arjun',
      primary_branch_id: null,
    });
    h.readRepo.findAssignedMembers.mockResolvedValueOnce([{ id: HARNESS_WORKOUT_MEMBER_ID, full_name: 'Aarav Sharma' }]);
    const ok = await service.listAssignedMembers(h.actor);
    expect(Array.isArray(ok)).toBe(true);
    expect(ok).toEqual([{ id: HARNESS_WORKOUT_MEMBER_ID, name: 'Aarav Sharma' }]);
  });

  it('creates a workout plan preserving All Levels label and normalizing tags', async () => {
    const h = await createWorkoutPlansHarness();
    const row = buildSeedWorkoutPlanRows()[0]!;
    h.readRepo.doesTitleExist.mockResolvedValue(false);
    h.writeRepo.insertPlan.mockResolvedValue({
      ...row,
      title: 'Mobility Flow',
      plan_json: { levelLabel: 'All Levels', focus: 'Mobility', workoutExercises: [] },
    });
    const orch = h.moduleRef.get(TrainerWorkoutPlanOrchestratorService);

    const res = await orch.createPlan(
      h.actor,
      {
        name: 'Mobility Flow',
        level: 'All Levels',
        days: 3,
        exercises: 1,
        focus: 'Mobility',
        duration: '30 mins',
        tags: 'Core, Mobility, core',
      },
      '11111111-1111-4111-8111-111111111111',
    );

    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data.level).toBe('All Levels');
    expect(h.writeRepo.insertPlan).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ level: 'BEGINNER', tags: ['Core', 'Mobility'] }),
    );
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalledTimes(1);
  });

  it('rejects create with zero exercises, bad date range, or duplicate title', async () => {
    const h = await createWorkoutPlansHarness();
    const orch = h.moduleRef.get(TrainerWorkoutPlanOrchestratorService);
    const base = { name: 'Test Plan', level: 'Beginner', days: 3, exercises: 0, focus: 'Strength', duration: '30 mins' };

    await expect(orch.createPlan(h.actor, base, '11111111-1111-4111-8111-111111111112')).rejects.toThrow(
      TrainerWorkoutPlanExercisesRequiredException,
    );
    await expect(
      orch.createPlan(h.actor, { ...base, exercises: 2, startDate: '2026-05-10', endDate: '2026-05-01' }, '11111111-1111-4111-8111-111111111113'),
    ).rejects.toThrow(TrainerWorkoutPlanInvalidDateRangeException);

    h.readRepo.doesTitleExist.mockResolvedValue(true);
    await expect(
      orch.createPlan(h.actor, { ...base, exercises: 2 }, '11111111-1111-4111-8111-111111111114'),
    ).rejects.toThrow(TrainerWorkoutPlanDuplicateTitleException);
  });

  it('enforces 404, 409 inactive, and 403 member ownership on batch assign', async () => {
    const h = await createWorkoutPlansHarness();
    const orch = h.moduleRef.get(TrainerWorkoutPlanOrchestratorService);
    const row = buildSeedWorkoutPlanRows()[0]!;

    h.readRepo.findPlanById.mockResolvedValueOnce(null);
    await expect(
      orch.assignPlan(h.actor, HARNESS_WORKOUT_PLAN_ID, { memberIds: [HARNESS_WORKOUT_MEMBER_ID] }, 'k1'),
    ).rejects.toThrow(TrainerWorkoutPlanNotFoundException);

    h.readRepo.findPlanById.mockResolvedValueOnce({ ...row, is_active: false });
    await expect(
      orch.assignPlan(h.actor, HARNESS_WORKOUT_PLAN_ID, { memberIds: [HARNESS_WORKOUT_MEMBER_ID] }, 'k2'),
    ).rejects.toThrow(TrainerWorkoutPlanInactiveException);

    h.readRepo.findPlanById.mockResolvedValueOnce(row);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({
      id: HARNESS_WORKOUT_STAFF_ID,
      full_name: 'Coach',
      primary_branch_id: null,
    });
    h.readRepo.findAuthorizedMemberIds.mockResolvedValueOnce([]);
    await expect(
      orch.assignPlan(h.actor, HARNESS_WORKOUT_PLAN_ID, { memberIds: [HARNESS_WORKOUT_MEMBER_ID] }, 'k3'),
    ).rejects.toThrow(TrainerWorkoutPlanMemberNotAssignedException);
  });

  it('batch-assigns authorized members and soft-deletes returning data: null', async () => {
    const h = await createWorkoutPlansHarness();
    const orch = h.moduleRef.get(TrainerWorkoutPlanOrchestratorService);
    const row = buildSeedWorkoutPlanRows()[0]!;

    h.readRepo.findPlanById.mockResolvedValueOnce(row);
    h.readRepo.findTrainerStaffByUserId.mockResolvedValueOnce({
      id: HARNESS_WORKOUT_STAFF_ID,
      full_name: 'Coach',
      primary_branch_id: null,
    });
    h.readRepo.findAuthorizedMemberIds.mockResolvedValueOnce([HARNESS_WORKOUT_MEMBER_ID]);

    const assigned = await orch.assignPlan(
      h.actor,
      HARNESS_WORKOUT_PLAN_ID,
      { memberIds: [HARNESS_WORKOUT_MEMBER_ID, HARNESS_WORKOUT_MEMBER_ID] },
      'k4',
    );
    expect(assigned.body.data).toEqual({
      workoutPlanId: HARNESS_WORKOUT_PLAN_ID,
      assignedMemberIds: [HARNESS_WORKOUT_MEMBER_ID],
    });
    expect(h.writeRepo.upsertMemberAssignments).toHaveBeenCalledTimes(1);

    const deleted = await orch.deletePlan(h.actor, HARNESS_WORKOUT_PLAN_ID, 'k5');
    expect(deleted.body.data).toBeNull();
    expect(h.writeRepo.softDeletePlan).toHaveBeenCalledTimes(1);
  });
});
