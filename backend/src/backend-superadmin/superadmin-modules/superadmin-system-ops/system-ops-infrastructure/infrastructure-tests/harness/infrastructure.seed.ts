// RESPONSIBILITY: Deterministic idempotent PG seed inserting 1 FAILED outbox incident row for Unit 29 live proof (Rule 0G-B).
// FLOW: Disposable PG 19 verification script -> seedInfrastructurePg(ds).

import type { DataSource } from 'typeorm';

/** Deterministic UUID for Unit 29 outbox incident test row. */
export const INFRA_SEED_IDS = Object.freeze({
  FAILED_EVENT_ID: '99000000-0000-4000-8000-000000002901',
  CORRELATION_ID: '99000000-0000-4000-8000-000000002999',
} as const);

/** Seeds one FAILED outbox event inside an idempotent transaction. */
export async function seedInfrastructurePg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    await manager.query(
      `INSERT INTO "events_outbox" (
         "event_id", "event_name", "event_version", "gym_id", "branch_id",
         "aggregate_id", "correlation_id", "occurred_at", "payload",
         "status", "attempts", "last_error"
       )
       VALUES (
         $1::uuid, 'SUPERADMIN.BACKUP.TRIGGERED', 1, NULL, NULL,
         $1::uuid, $2::uuid, now() - interval '30 minutes', '{}'::jsonb,
         'FAILED'::events_outbox_status_enum, 5, 'INTERNAL_SECRET_STACK_TRACE_MUST_NOT_LEAK'
       )
       ON CONFLICT ("event_id") DO NOTHING`,
      [INFRA_SEED_IDS.FAILED_EVENT_ID, INFRA_SEED_IDS.CORRELATION_ID],
    );
  });
}
