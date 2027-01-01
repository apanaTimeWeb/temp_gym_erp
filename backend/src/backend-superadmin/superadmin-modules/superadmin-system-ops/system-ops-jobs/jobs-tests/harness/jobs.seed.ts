// RESPONSIBILITY: Deterministic idempotent PostgreSQL seeder for system-ops-jobs (Rule 0G-B, Gate 8).
// FLOW: Disposable PG 19 verification script -> seedJobsPg(ds) -> repeatable events_outbox rows.

import { JOBS_CANCELLED_SENTINEL } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';

import type { DataSource } from 'typeorm';

/** Deterministic UUIDs for disposable PG verification of Unit 30. */
export const JOBS_SEED_IDS = Object.freeze({
  JOB_PENDING_BILLING_ID: '99000000-0000-4000-8000-000000003011',
  JOB_PUBLISHED_EMAIL_ID: '99000000-0000-4000-8000-000000003012',
  JOB_FAILED_WEBHOOK_ID: '99000000-0000-4000-8000-000000003013',
  JOB_DEAD_LETTER_DB_ID: '99000000-0000-4000-8000-000000003014',
  JOB_CANCELLED_EXPORT_ID: '99000000-0000-4000-8000-000000003015',
  GYM_REF_ID: '99000000-0000-4000-8000-000000003091',
} as const);

/** Seeds 5 representative events_outbox rows covering PENDING, PUBLISHED, FAILED, dead-letter, and cancelled sentinel. */
export async function seedJobsPg(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const rows = [
      [
        JOBS_SEED_IDS.JOB_PENDING_BILLING_ID,
        'billing.invoice.generate',
        JOBS_SEED_IDS.GYM_REF_ID,
        'PENDING',
        0,
        null,
        JSON.stringify({ invoiceRef: 'INV-3001', apiKey: 'must_be_redacted', email: 'a@b.test' }),
        35,
        null,
      ],
      [
        JOBS_SEED_IDS.JOB_PUBLISHED_EMAIL_ID,
        'email.receipt.send',
        JOBS_SEED_IDS.GYM_REF_ID,
        'PUBLISHED',
        1,
        null,
        JSON.stringify({ template: 'receipt_v1', token: 'secret_tok' }),
        120,
        118,
      ],
      [
        JOBS_SEED_IDS.JOB_FAILED_WEBHOOK_ID,
        'webhook.razorpay.deliver',
        JOBS_SEED_IDS.GYM_REF_ID,
        'FAILED',
        2,
        'Upstream 502 Bad Gateway\nsecret=should_not_leak',
        JSON.stringify({ webhookId: 'wh_1', signatureSecret: 'raw_sig' }),
        20,
        null,
      ],
      [
        JOBS_SEED_IDS.JOB_DEAD_LETTER_DB_ID,
        'database.tenant.sync',
        null,
        'FAILED',
        4,
        'Connection pool exhausted',
        JSON.stringify({ scope: 'pool_check' }),
        180,
        null,
      ],
      [
        JOBS_SEED_IDS.JOB_CANCELLED_EXPORT_ID,
        'export.report.build',
        JOBS_SEED_IDS.GYM_REF_ID,
        'FAILED',
        1,
        JOBS_CANCELLED_SENTINEL,
        JSON.stringify({ reportType: 'monthly' }),
        50,
        null,
      ],
    ] as const;

    for (const [
      id,
      eventName,
      gymId,
      status,
      attempts,
      lastError,
      payload,
      occurredMinsAgo,
      publishedMinsAgo,
    ] of rows) {
      await manager.query(
        `INSERT INTO "events_outbox" (
           "id", "event_id", "event_name", "event_version", "gym_id",
           "branch_id", "aggregate_id", "correlation_id", "occurred_at",
           "payload", "status", "attempts", "published_at", "last_error"
         )
         VALUES (
           $1::uuid, $1::uuid, $2::varchar, 1, $3::uuid,
           NULL, $1::uuid, $1::uuid, now() - ($4::int * interval '1 minute'),
           $5::jsonb, $6::events_outbox_status_enum, $7::int,
           CASE WHEN $8::int IS NULL THEN NULL ELSE now() - ($8::int * interval '1 minute') END,
           $9::text
         )
         ON CONFLICT ("id") DO NOTHING`,
        [
          id,
          eventName,
          gymId,
          occurredMinsAgo,
          payload,
          status,
          attempts,
          publishedMinsAgo,
          lastError,
        ],
      );
    }
  });
}
