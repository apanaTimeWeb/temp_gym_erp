// RESPONSIBILITY: Creates core platform foundation tables (events_outbox, idempotency_keys, audit_logs, events_log) (Rules 8A.1, 24, 30, 60, 100, 103, 118).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> idempotent schema bootstrap (reversible ADDITIVE migration).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Every PK_, UQ_, IDX_ constraint is explicitly named and verified <= 63 bytes (Rule 100).
 */
export class CorePlatformCreatePlatformFoundationTables1766476800000 implements MigrationInterface {
  name = 'CorePlatformCreatePlatformFoundationTables1766476800000';

  /**
   * Creates global platform enum types and foundation tables.
   */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(
      `CREATE TYPE "events_outbox_status_enum" AS ENUM ('PENDING', 'PUBLISHED', 'FAILED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "idempotency_keys_status_enum" AS ENUM ('IN_PROGRESS', 'COMPLETED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "events_outbox" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "event_id" uuid NOT NULL,
        "event_name" varchar(120) NOT NULL,
        "event_version" integer NOT NULL DEFAULT 1,
        "gym_id" uuid NULL,
        "branch_id" uuid NULL,
        "aggregate_id" uuid NOT NULL,
        "correlation_id" uuid NOT NULL,
        "occurred_at" timestamptz NOT NULL,
        "payload" jsonb NOT NULL,
        "status" "events_outbox_status_enum" NOT NULL DEFAULT 'PENDING',
        "attempts" integer NOT NULL DEFAULT 0,
        "published_at" timestamptz NULL,
        "last_error" text NULL,
        CONSTRAINT "PK_events_outbox" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_events_outbox_event_id" UNIQUE ("event_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_events_outbox_status_created_at" ON "events_outbox" ("status", "created_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "idempotency_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "actor_id" varchar(128) NOT NULL,
        "tenant_scope" varchar(160) NOT NULL,
        "endpoint" varchar(200) NOT NULL,
        "idempotency_key" uuid NOT NULL,
        "request_hash" varchar(64) NOT NULL,
        "status" "idempotency_keys_status_enum" NOT NULL DEFAULT 'IN_PROGRESS',
        "response_status_code" integer NULL,
        "response_body" jsonb NULL,
        "expires_at" timestamptz NOT NULL,
        CONSTRAINT "PK_idempotency_keys" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_idempotency_keys_scope" UNIQUE ("actor_id", "tenant_scope", "endpoint", "idempotency_key")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_idempotency_keys_expires_at" ON "idempotency_keys" ("expires_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "gym_id" uuid NULL,
        "branch_id" uuid NULL,
        "actor_id" varchar(128) NOT NULL,
        "actor_role" varchar(64) NOT NULL,
        "action" varchar(120) NOT NULL,
        "entity_type" varchar(100) NOT NULL,
        "entity_id" varchar(128) NOT NULL,
        "old_value" jsonb NULL,
        "new_value" jsonb NULL,
        "correlation_id" uuid NULL,
        "ip_address" varchar(64) NULL,
        CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_gym_id_created_at" ON "audit_logs" ("gym_id", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_entity_type_entity_id" ON "audit_logs" ("entity_type", "entity_id")`,
    );

    await queryRunner.query(`
      CREATE TABLE "events_log" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "event_id" uuid NOT NULL,
        "event_name" varchar(120) NOT NULL,
        "event_version" integer NOT NULL DEFAULT 1,
        "gym_id" uuid NULL,
        "branch_id" uuid NULL,
        "aggregate_id" uuid NOT NULL,
        "correlation_id" uuid NOT NULL,
        "occurred_at" timestamptz NOT NULL,
        "payload" jsonb NOT NULL,
        CONSTRAINT "PK_events_log" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_events_log_event_id" UNIQUE ("event_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_events_log_gym_id_occurred_at" ON "events_log" ("gym_id", "occurred_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_log_event_name_occurred_at" ON "events_log" ("event_name", "occurred_at")`,
    );
  }

  /**
   * Reverts platform foundation tables and enum types cleanly.
   */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "events_log"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "idempotency_keys"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "events_outbox"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "idempotency_keys_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "events_outbox_status_enum"`);
  }
}
