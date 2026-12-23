// RESPONSIBILITY: Creates TENANT_DB.payouts with FK to branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePayoutsCreatePayoutsTable1766479080000 implements MigrationInterface {
  name = 'AdminFinancePayoutsCreatePayoutsTable1766479080000';

  /** Creates payouts table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "payouts_status_enum" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "payouts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "recipient_name" varchar(120) NOT NULL,
        "amount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "payouts_status_enum" NOT NULL DEFAULT 'PENDING',
        "reference_code" varchar(80) NULL,
        "paid_at" timestamptz NULL,
        CONSTRAINT "PK_payouts" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_payouts_amt_pos" CHECK ("amount_minor" > 0),
        CONSTRAINT "FK_payouts_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops payouts table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "payouts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payouts_status_enum"`);
  }
}
