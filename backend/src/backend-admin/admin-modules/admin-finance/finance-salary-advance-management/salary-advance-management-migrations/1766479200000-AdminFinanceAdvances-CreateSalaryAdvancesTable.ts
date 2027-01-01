// RESPONSIBILITY: Creates TENANT_DB.salary_advances with FKs to branches and staff (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinanceAdvancesCreateSalaryAdvancesTable1766479200000 implements MigrationInterface {
  name = 'AdminFinanceAdvancesCreateSalaryAdvancesTable1766479200000';

  /** Creates salary_advances table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "salary_advances_status_enum" AS ENUM ('PENDING', 'APPROVED', 'DISBURSED', 'RECOVERED', 'REJECTED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "salary_advances" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "amount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "reason" varchar(300) NULL,
        "status" "salary_advances_status_enum" NOT NULL DEFAULT 'PENDING',
        CONSTRAINT "PK_salary_advances" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_sal_adv_amt_pos" CHECK ("amount_minor" > 0),
        CONSTRAINT "FK_sal_adv_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_sal_adv_staff_staff_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops salary_advances table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "salary_advances"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "salary_advances_status_enum"`);
  }
}
