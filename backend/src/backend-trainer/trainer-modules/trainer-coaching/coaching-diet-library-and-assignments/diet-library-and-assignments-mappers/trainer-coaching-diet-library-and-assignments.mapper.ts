// RESPONSIBILITY: Maps TENANT_DB.diet_plans rows to domain models and FE-parity wire DTOs (Rules 56, 82A).
// FLOW: Repository row -> mapDietPlanRowToDomain -> mapDietPlanDomainToWire -> Controller response.

import { normalizeDietMeals } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-domain/trainer-coaching-diet-library-and-assignments.domain';

import type {
  RawTrainerDietAssignedMemberRow,
  RawTrainerDietPlanRow,
  TrainerDietAssignedMemberWireData,
  TrainerDietPlanDomain,
  TrainerDietPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

function readMeals(planJson: unknown): unknown {
  if (!planJson || typeof planJson !== 'object' || Array.isArray(planJson)) return [];
  return (planJson as Record<string, unknown>).meals ?? [];
}

/** Converts raw PG row to pure domain object hiding tenant/internal columns. */
export function mapDietPlanRowToDomain(row: RawTrainerDietPlanRow): TrainerDietPlanDomain {
  return {
    id: row.id,
    name: row.title,
    goal: row.goal,
    calories: row.calories_target,
    protein: row.protein_g,
    carbs: row.carbs_g,
    fats: row.fats_g,
    description: row.description,
    meals: normalizeDietMeals(readMeals(row.plan_json)),
    isActive: Boolean(row.is_active),
    deletionRequested: Boolean(row.deletion_requested),
    deletionReason: row.deletion_reason,
    createdBy: row.created_by_name,
  };
}

/** Converts domain model to wire DTO matching FE TrainerLibraryDietPlanSchema 1:1. */
export function mapDietPlanDomainToWire(domain: TrainerDietPlanDomain): TrainerDietPlanWireData {
  return {
    id: domain.id,
    name: domain.name,
    goal: domain.goal,
    ...(domain.calories !== null ? { calories: domain.calories } : {}),
    ...(domain.protein !== null ? { protein: domain.protein } : {}),
    ...(domain.carbs !== null ? { carbs: domain.carbs } : {}),
    ...(domain.fats !== null ? { fats: domain.fats } : {}),
    ...(domain.description !== null ? { description: domain.description } : {}),
    meals: domain.meals,
    isActive: domain.isActive,
    ...(domain.deletionRequested ? { deletionRequested: true } : {}),
    ...(domain.deletionReason ? { deletionReason: domain.deletionReason } : {}),
    ...(domain.createdBy ? { createdBy: domain.createdBy } : {}),
  };
}

/** Maps assigned member row with nullable current assignedDietPlanId. */
export function mapDietAssignedMemberToWire(
  row: RawTrainerDietAssignedMemberRow,
): TrainerDietAssignedMemberWireData {
  return {
    id: row.id,
    name: row.full_name,
    assignedDietPlanId: row.assigned_diet_plan_id ?? null,
  };
}
