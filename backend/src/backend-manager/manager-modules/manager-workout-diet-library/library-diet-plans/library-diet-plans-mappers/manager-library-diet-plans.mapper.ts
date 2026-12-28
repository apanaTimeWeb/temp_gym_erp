// RESPONSIBILITY: Pure entity-to-wire mapper for library-diet-plans omitting null optional fields for FE Zod parity (Rule 34).
import type { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';
import type {
  DietMealWire,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';

/** Maps DietPlanEntity to FE-matching DietPlanWire without leaking internal gymId/branchId or null optionals. */
export function toDietPlanWire(entity: DietPlanEntity): DietPlanWire {
  const rawMeals = entity.planJson?.meals;
  const meals: DietMealWire[] = Array.isArray(rawMeals) ? (rawMeals as DietMealWire[]) : [];
  return {
    id: entity.id,
    name: entity.title,
    goal: entity.goal,
    ...(entity.caloriesTarget !== null && entity.caloriesTarget !== undefined ? { calories: entity.caloriesTarget } : {}),
    ...(entity.proteinG !== null && entity.proteinG !== undefined ? { protein: entity.proteinG } : {}),
    ...(entity.carbsG !== null && entity.carbsG !== undefined ? { carbs: entity.carbsG } : {}),
    ...(entity.fatsG !== null && entity.fatsG !== undefined ? { fats: entity.fatsG } : {}),
    ...(entity.description !== null && entity.description !== undefined ? { description: entity.description } : {}),
    meals,
    isActive: entity.isActive,
    deletionRequested: entity.deletionRequested,
    ...(entity.deletionReason !== null && entity.deletionReason !== undefined ? { deletionReason: entity.deletionReason } : {}),
    ...(entity.createdByName !== null && entity.createdByName !== undefined ? { createdBy: entity.createdByName } : {}),
  };
}
