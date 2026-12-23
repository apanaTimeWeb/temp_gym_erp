// RESPONSIBILITY: Creates TENANT_DB.expenses with FK to branches and non-negative amount check (Rules 24, 60, 100, 118).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceExpensesCreateExpensesTable1766479020000 implements MigrationInterface {
  name = 'AdminFinanceExpensesCreateExpensesTable1766479020000';

  /** Creates expenses table and branch/status/date index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "expenses_status_enum" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "expenses" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "category" varchar(64) NOT NULL,
        "title" varchar(160) NOT NULL,
        "amount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "expense_date" date NOT NULL,
        "status" "expenses_status_enum" NOT NULL DEFAULT 'DRAFT',
        "approved_by_user_id" uuid NULL,
        CONSTRAINT "PK_expenses" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_expenses_amt_nn" CHECK ("amount_minor" >= 0),
        CONSTRAINT "FK_expenses_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_expenses_branch_stat_date" ON "expenses" ("branch_id", "status", "expense_date")`,
    );
  }

  /** Drops expenses table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "expenses"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "expenses_status_enum"`);
  }
}
