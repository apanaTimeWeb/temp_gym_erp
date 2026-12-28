// RESPONSIBILITY: Deterministic seed builders for library-diet-plans unit tests & harness (Gate 8).
import { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_ACTOR_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_DIET_PLAN_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_REQUEST_ID = '55555555-5555-4555-8555-555555555555';

export function buildSeededDietPlanEntity(overrides: Partial<DietPlanEntity> = {}): DietPlanEntity {
  const entity = new DietPlanEntity();
  entity.id = HARNESS_DIET_PLAN_ID;
  entity.gymId = HARNESS_GYM_ID;
  entity.branchId = null;
  entity.title = 'Lean Weight Loss';
  entity.goal = 'Weight Loss';
  entity.caloriesTarget = 1600;
  entity.proteinG = 120;
  entity.carbsG = 150;
  entity.fatsG = 45;
  entity.description = 'Balanced calorie-controlled plan.';
  entity.isActive = true;
  entity.deletionRequested = false;
  entity.deletionReason = null;
  entity.planJson = { meals: ['Breakfast', 'Lunch', 'Dinner'] };
  entity.createdById = HARNESS_ACTOR_ID;
  entity.createdByName = null;
  entity.updatedById = HARNESS_ACTOR_ID;
  entity.createdAt = new Date('2026-01-01T00:00:00.000Z');
  entity.updatedAt = new Date('2026-01-01T00:00:00.000Z');
  entity.deletedAt = null;
  return Object.assign(entity, overrides);
}
