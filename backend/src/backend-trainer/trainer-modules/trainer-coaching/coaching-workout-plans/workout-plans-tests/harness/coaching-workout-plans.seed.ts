// RESPONSIBILITY: Idempotent standalone harness seed fixture for coaching-workout-plans (Rules 0G-B, 55, 14-Gate Freeze #8).
// FLOW: Local harness / disposable TENANT_DB -> transactional upsert of deterministic workout plans (zero prod runs).

import type { RawTrainerWorkoutPlanRow } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

export const HARNESS_WORKOUT_GYM_ID = '00000000-0000-4000-8000-000000000010';
export const HARNESS_WORKOUT_BRANCH_ID = '00000000-0000-4000-8000-000000000020';
export const HARNESS_WORKOUT_ACTOR_ID = '00000000-0000-4000-8000-000000000030';
export const HARNESS_WORKOUT_STAFF_ID = '00000000-0000-4000-8000-000000000040';
export const HARNESS_WORKOUT_MEMBER_ID = '00000000-0000-4000-8000-000000000050';
export const HARNESS_WORKOUT_PLAN_ID = '00000000-0000-4000-8000-000000000711';

export function buildSeedWorkoutPlanRows(): RawTrainerWorkoutPlanRow[] {
  const now = new Date('2026-01-10T08:00:00.000Z');
  return [
    {
      id: HARNESS_WORKOUT_PLAN_ID,
      title: 'Full Body Fundamentals',
      goal: 'Strength',
      level: 'BEGINNER',
      days_count: 3,
      exercises_count: 2,
      duration: '45 mins',
      tags: ['Full Body', 'Beginner'],
      is_active: true,
      plan_json: {
        focus: 'Strength',
        goal: 'Build basic strength and familiarity with gym equipment.',
        workoutExercises: [
          { name: 'Leg Press', sets: 3, reps: '10-12', weight: '', restTime: '60s', sortOrder: 0 },
          { name: 'Lat Pulldown', sets: 3, reps: '10-12', weight: '', restTime: '60s', sortOrder: 1 },
        ],
      },
      created_at: now,
      updated_at: now,
    },
  ];
}
