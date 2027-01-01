// RESPONSIBILITY: Deterministic standalone seed helper for trainer exercise management harness (Rules 0G-B, 101).
// FLOW: coaching-exercise-management.harness.ts -> seedTrainerExercises() -> TENANT_DB.exercises.

import type { DataSource } from 'typeorm';

export const HARNESS_EX_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_EX_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_EX_USER_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_EX_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';

/** Idempotently seeds one exercise row for standalone harness tests. */
export async function seedTrainerExercises(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `INSERT INTO "exercises" ("id", "gym_id", "branch_id", "name", "muscle_group", "muscle_groups", "equipment", "difficulty", "category")
     VALUES ($1::uuid, $2::uuid, $3::uuid, 'Barbell Squat', 'Quadriceps', '["Quadriceps"]'::jsonb, 'Barbell', 'INTERMEDIATE'::exercises_difficulty_enum, 'Strength')
     ON CONFLICT ("id") DO NOTHING`,
    [HARNESS_EX_ID, HARNESS_EX_GYM_ID, HARNESS_EX_BRANCH_ID],
  );
}
