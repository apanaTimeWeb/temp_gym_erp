// RESPONSIBILITY: Deterministic seed row builders for assigned-workout-plans unit tests & harness (Gate 8).
import type { AssignedWorkoutPlanRow } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_ASSIGNMENT_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_REQUEST_ID = '55555555-5555-4555-8555-555555555555';

export function buildSeededAssignmentRow(overrides: Partial<AssignedWorkoutPlanRow> = {}): AssignedWorkoutPlanRow {
  return {
    id: HARNESS_ASSIGNMENT_ID,
    member_name: 'Amit Sharma',
    plan_name: 'Upper/Lower Split',
    start_date: '2026-09-01',
    ...overrides,
  };
}
