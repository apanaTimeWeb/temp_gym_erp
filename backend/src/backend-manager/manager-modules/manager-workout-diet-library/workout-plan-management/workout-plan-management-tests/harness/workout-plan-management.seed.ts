// RESPONSIBILITY: Deterministic seed builders for workout-plan-management unit tests & harness (Gate 8).
import {
  WorkoutPlanEntity,
  WorkoutPlanLevel,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_PLAN_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_REQUEST_ID = '55555555-5555-4555-8555-555555555555';

export function buildSeededWorkoutPlanEntity(overrides: Partial<WorkoutPlanEntity> = {}): WorkoutPlanEntity {
  const entity = new WorkoutPlanEntity();
  entity.id = HARNESS_PLAN_ID;
  entity.gymId = HARNESS_GYM_ID;
  entity.branchId = null;
  entity.title = 'Upper/Lower Split';
  entity.goal = 'Hypertrophy';
  entity.level = WorkoutPlanLevel.INTERMEDIATE;
  entity.daysCount = 4;
  entity.exercisesCount = 24;
  entity.duration = '8 weeks';
  entity.tags = ['strength', 'hypertrophy'];
  entity.isActive = true;
  entity.planJson = {};
  entity.createdById = HARNESS_ACTOR_ID;
  entity.updatedById = HARNESS_ACTOR_ID;
  entity.createdAt = new Date('2026-01-01T00:00:00.000Z');
  entity.updatedAt = new Date('2026-01-01T00:00:00.000Z');
  entity.deletedAt = null;
  return Object.assign(entity, overrides);
}
