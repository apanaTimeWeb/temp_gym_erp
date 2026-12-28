// RESPONSIBILITY: Pure SQL-row to wire mapper for assigned-workout-plans without leaking tenant/internal IDs (Rule 34).
import { ASSIGNED_WORKOUT_PLANS_FALLBACKS } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';
import {
  formatCivilDateOnly,
  resolveDisplayLabel,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-domain/manager-assigned-workout-plans.domain';

import type {
  AssignedWorkoutPlanRow,
  AssignedWorkoutPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';

/** Maps one joined SQL row to FE-contracted ManagerWorkoutPlansAssignment shape. */
export function toAssignedWorkoutPlanWire(row: AssignedWorkoutPlanRow): AssignedWorkoutPlanWire {
  return {
    id: row.id,
    memberName: resolveDisplayLabel(row.member_name),
    planName: resolveDisplayLabel(row.plan_name),
    // CONTRACT_MISSING: TENANT_DB.assigned_workout_plans lacks assigned_by_id / assigned_by_name column.
    assignedBy: ASSIGNED_WORKOUT_PLANS_FALLBACKS.UNSPECIFIED,
    startDate: formatCivilDateOnly(row.start_date),
  };
}
