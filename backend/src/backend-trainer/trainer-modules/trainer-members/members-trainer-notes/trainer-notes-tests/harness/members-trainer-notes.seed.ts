// RESPONSIBILITY: Deterministic standalone seed helper for trainer notes harness (Rules 0G-B, 101).
// FLOW: members-trainer-notes.harness.ts -> seedTrainerNotesFixture() -> TENANT_DB.trainer_notes.

import type { DataSource } from 'typeorm';

export const HARNESS_NOTE_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_NOTE_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_NOTE_USER_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_NOTE_STAFF_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_NOTE_MEMBER_ID = '77777777-7777-4777-8777-777777777771';
export const HARNESS_NOTE_ID = '88888888-8888-4888-8888-888888888881';

/** Idempotently seeds one trainer note row for standalone harness verification. */
export async function seedTrainerNotes(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `INSERT INTO "trainer_notes" ("id", "gym_id", "branch_id", "member_id", "trainer_staff_id", "note_text")
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, 'Great progress on deadlifts.')
     ON CONFLICT ("id") DO NOTHING`,
    [HARNESS_NOTE_ID, HARNESS_NOTE_GYM_ID, HARNESS_NOTE_BRANCH_ID, HARNESS_NOTE_MEMBER_ID, HARNESS_NOTE_STAFF_ID],
  );
}
