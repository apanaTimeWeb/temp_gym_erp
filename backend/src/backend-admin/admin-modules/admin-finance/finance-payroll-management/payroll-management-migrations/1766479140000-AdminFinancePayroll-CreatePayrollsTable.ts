// RESPONSIBILITY: Creates TENANT_DB.payrolls with unique (staff_id, period_month) index (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePayrollCreatePayrollsTable1766479140000 implements MigrationInterface {
  name = 'AdminFinancePayrollCreatePayrollsTable1766479140000';

  /** Creates payrolls table and checks YYYY-MM format & non-negative amounts. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "payrolls_status_enum" AS ENUM ('PENDING', 'PARTIAL', 'PAID')`,
    );

    await queryRunner.query(`
      CREATE TABLE "payrolls" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "period_month" varchar(7) NOT NULL,
        "total_minor" integer NOT NULL DEFAULT 0,
        "paid_minor" integer NOT NULL DEFAULT 0,
        "pending_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "payrolls_status_enum" NOT NULL DEFAULT 'PENDING',
        CONSTRAINT "PK_payrolls" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_payrolls_month_fmt" CHECK ("period_month" ~ '^[0-9]{4}-[0-9]{2}$'),
        CONSTRAINT "CHK_payrolls_amts_nn" CHECK ("total_minor" >= 0 AND "paid_minor" >= 0 AND "pending_minor" >= 0),
        CONSTRAINT "FK_payrolls_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_payrolls_staff_staff_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_payrolls_staff_month_active" ON "payrolls" ("staff_id", "period_month") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops payrolls table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "payrolls"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payrolls_status_enum"`);
  }
}
