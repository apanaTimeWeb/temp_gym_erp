// RESPONSIBILITY: Forward migration adding package description and assignment session/date/payment/audit cols + checks & indexes (Rules 24A, 60, 95, 100, 109).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerPtAssignmentsAddSessionAndPaymentColumns1766483040000
  implements MigrationInterface
{
  name = 'ManagerPtAssignmentsAddSessionAndPaymentColumns1766483040000';

  /** Adds pt_packages.description and pt_assignments session/date/payment/audit columns. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "pt_assignments_payment_status_enum" AS ENUM ('PAID', 'PARTIAL', 'PENDING')
    `);
    await queryRunner.query(`
      ALTER TABLE "pt_packages"
        ADD COLUMN "description" varchar(500) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "pt_assignments"
        ADD COLUMN "total_sessions" integer NOT NULL DEFAULT 0,
        ADD COLUMN "completed_sessions" integer NOT NULL DEFAULT 0,
        ADD COLUMN "start_date" date NULL,
        ADD COLUMN "end_date" date NULL,
        ADD COLUMN "next_session_date" date NULL,
        ADD COLUMN "payment_status" "pt_assignments_payment_status_enum" NOT NULL DEFAULT 'PENDING',
        ADD COLUMN "amount_paid_minor" integer NOT NULL DEFAULT 0,
        ADD COLUMN "created_by_id" uuid NULL,
        ADD COLUMN "updated_by_id" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "pt_assignments"
        ADD CONSTRAINT "CHK_pt_assign_sess_nn"
          CHECK ("total_sessions" >= 0 AND "completed_sessions" >= 0),
        ADD CONSTRAINT "CHK_pt_assign_paid_nn"
          CHECK ("amount_paid_minor" >= 0),
        ADD CONSTRAINT "CHK_pt_assign_currency_iso3"
          CHECK (char_length("currency") = 3 AND "currency" = upper("currency"))
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_pt_assign_gym_br_status"
        ON "pt_assignments" ("gym_id", "branch_id", "status")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_pt_assign_gym_br_trainer"
        ON "pt_assignments" ("gym_id", "branch_id", "trainer_staff_id")
        WHERE "deleted_at" IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_pt_assign_gym_br_end_dt"
        ON "pt_assignments" ("gym_id", "branch_id", "end_date")
        WHERE "deleted_at" IS NULL AND "status" = 'ACTIVE'
    `);
  }

  /** Reverts added indexes, constraints, columns, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_pt_assign_gym_br_end_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_pt_assign_gym_br_trainer"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_pt_assign_gym_br_status"`);
    await queryRunner.query(`
      ALTER TABLE "pt_assignments"
        DROP CONSTRAINT IF EXISTS "CHK_pt_assign_currency_iso3",
        DROP CONSTRAINT IF EXISTS "CHK_pt_assign_paid_nn",
        DROP CONSTRAINT IF EXISTS "CHK_pt_assign_sess_nn",
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "created_by_id",
        DROP COLUMN IF EXISTS "amount_paid_minor",
        DROP COLUMN IF EXISTS "payment_status",
        DROP COLUMN IF EXISTS "next_session_date",
        DROP COLUMN IF EXISTS "end_date",
        DROP COLUMN IF EXISTS "start_date",
        DROP COLUMN IF EXISTS "completed_sessions",
        DROP COLUMN IF EXISTS "total_sessions"
    `);
    await queryRunner.query(`
      ALTER TABLE "pt_packages"
        DROP COLUMN IF EXISTS "description"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "pt_assignments_payment_status_enum"`);
  }
}
