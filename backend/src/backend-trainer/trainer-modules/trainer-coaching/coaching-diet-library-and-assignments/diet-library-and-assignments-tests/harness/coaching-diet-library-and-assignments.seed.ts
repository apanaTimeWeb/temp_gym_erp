// RESPONSIBILITY: Idempotent standalone harness seed fixture for coaching-diet-library-and-assignments (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Local harness / unit tests -> deterministic diet plan rows (zero prod writes).

import type { RawTrainerDietPlanRow } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

export const HARNESS_DIET_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_DIET_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_DIET_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_DIET_STAFF_ID = '00000000-0000-4000-8000-000000000040';
export const HARNESS_DIET_MEMBER_ID = '00000000-0000-4000-8000-000000000050';
export const HARNESS_DIET_PLAN_ID = '00000000-0000-4000-8000-000000000811';

export function buildSeedDietPlanRows(): RawTrainerDietPlanRow[] {
  return [
    {
      id: HARNESS_DIET_PLAN_ID,
      title: 'Lean Protein Plan',
      goal: 'Weight Loss',
      calories_target: 1800,
      protein_g: 150,
      carbs_g: 140,
      fats_g: 55,
      description: 'High-protein plan for gradual fat loss.',
      is_active: true,
      deletion_requested: false,
      deletion_reason: null,
      plan_json: { meals: ['Protein oats', { name: 'Lunch', calories: 550, foods: ['Chicken', 'Rice'] }] },
      created_by_name: 'Coach Arjun',
    },
  ];
}
