// RESPONSIBILITY: Creates platform_gyms + platform_gym_lifecycle_events AND attaches deferred Wave 1 FK_auth_utm_plat_gyms_gym_id (Rules 24, 39, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE schema migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Every PK_, FK_, UQ_, IDX_, CHK_ identifier is explicitly named and verified <= 63 bytes (Rule 100).
 */
export class SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000 implements MigrationInterface {
  name = 'SuperadminGymsDirectoryCreatePlatformGymsTables1766477140000';

  /** Creates gym enums, tenant registry, lifecycle event ledger, and Wave 1 deferred FK. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "platform_gyms_billing_cycle_enum" AS ENUM ('MONTHLY', 'ANNUAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "platform_gyms_access_status_enum" AS ENUM ('ACTIVE', 'INACTIVE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "platform_gyms_subscription_state_enum" AS ENUM ('TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "platform_gyms_provisioning_status_enum" AS ENUM ('REQUESTED', 'PROVISIONING', 'MIGRATING', 'VERIFYING', 'ACTIVE', 'PROVISIONING_FAILED', 'MIGRATION_FAILED', 'SUSPENDED', 'DELETION_PENDING')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_gyms" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "code" varchar(32) NOT NULL,
        "slug" varchar(64) NOT NULL,
        "gym_name" varchar(120) NOT NULL,
        "db_name" varchar(63) NOT NULL,
        "schema_version" varchar(32) NOT NULL DEFAULT 'v1.0.0',
        "owner_name" varchar(120) NOT NULL,
        "owner_email" varchar(254) NOT NULL,
        "phone" varchar(20) NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "timezone" varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
        "billing_cycle" "platform_gyms_billing_cycle_enum" NOT NULL DEFAULT 'MONTHLY',
        "access_status" "platform_gyms_access_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "subscription_state" "platform_gyms_subscription_state_enum" NOT NULL DEFAULT 'TRIAL',
        "provisioning_status" "platform_gyms_provisioning_status_enum" NOT NULL DEFAULT 'REQUESTED',
        "plan_label" varchar(60) NOT NULL DEFAULT 'TRIAL',
        "member_count" integer NOT NULL DEFAULT 0,
        "monthly_revenue_minor" integer NOT NULL DEFAULT 0,
        "city" varchar(120) NULL,
        "state" varchar(120) NULL,
        "address" varchar(300) NULL,
        "postal_code" varchar(20) NULL,
        "gst_number" varchar(32) NULL,
        "aadhaar_encrypted" text NULL,
        "trial_ends_at" timestamptz NULL,
        CONSTRAINT "PK_platform_gyms" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_gyms_db_name_fmt" CHECK ("db_name" ~ '^[a-z][a-z0-9_]{2,62}$'),
        CONSTRAINT "CHK_plat_gyms_counts_nn" CHECK ("member_count" >= 0 AND "monthly_revenue_minor" >= 0)
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_gyms_code_active" ON "platform_gyms" ("code") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_gyms_slug_active" ON "platform_gyms" ("slug") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_gyms_db_name_active" ON "platform_gyms" ("db_name") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_gyms_access_sub_state" ON "platform_gyms" ("access_status", "subscription_state")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_gyms_prov_status" ON "platform_gyms" ("provisioning_status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_gyms_created_at" ON "platform_gyms" ("created_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_gym_lifecycle_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "gym_id" uuid NOT NULL,
        "event_type" varchar(64) NOT NULL,
        "from_value" varchar(120) NULL,
        "to_value" varchar(120) NOT NULL,
        "reason" varchar(200) NULL,
        "note" varchar(500) NULL,
        "actor_id" varchar(128) NOT NULL,
        "actor_name" varchar(120) NOT NULL,
        "attempt_id" uuid NULL,
        CONSTRAINT "PK_platform_gym_lifecycle_events" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_gym_evt_plat_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_gym_evt_gym_created" ON "platform_gym_lifecycle_events" ("gym_id", "created_at")`,
    );

    // Attach Wave 1 deferred foreign key on MASTER_DB.auth_user_tenant_memberships.gym_id.
    await queryRunner.query(
      `ALTER TABLE "auth_user_tenant_memberships" ADD CONSTRAINT "FK_auth_utm_plat_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT`,
    );
  }

  /** Reverts deferred FK, lifecycle event ledger, platform_gyms table, and enum types cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auth_user_tenant_memberships" DROP CONSTRAINT IF EXISTS "FK_auth_utm_plat_gyms_gym_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_gym_lifecycle_events"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_gyms"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "platform_gyms_provisioning_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "platform_gyms_subscription_state_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "platform_gyms_access_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "platform_gyms_billing_cycle_enum"`);
  }
}
