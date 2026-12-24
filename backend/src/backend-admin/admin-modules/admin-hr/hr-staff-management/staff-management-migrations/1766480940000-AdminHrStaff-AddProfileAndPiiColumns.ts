// RESPONSIBILITY: Adds missing profile, PII-encrypted PAN, salary_type, and index DDL to TENANT_DB.staff (Rules 24, 53, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE forward migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. All names <= 63 bytes (Rule 100). */
export class AdminHrStaffAddProfileAndPiiColumns1766480940000 implements MigrationInterface {
  name = 'AdminHrStaffAddProfileAndPiiColumns1766480940000';

  /** Adds typed staff profile columns, encrypted PAN, CHECK constraints, and query indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "gender" varchar(16) NOT NULL DEFAULT 'MALE'`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "address" varchar(300) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "bank_name" varchar(120) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "ifsc_code" varchar(20) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "pan_encrypted" text NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "emergency_contact_name" varchar(120) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "emergency_contact_phone" varchar(20) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "department" varchar(80) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "contract_type" varchar(60) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "salary_type" varchar(20) NOT NULL DEFAULT 'MONTHLY'`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "payment_cycle" varchar(40) NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "termination_date" date NULL`);
    await queryRunner.query(`ALTER TABLE "staff" ADD COLUMN "certifications" jsonb NOT NULL DEFAULT '[]'::jsonb`);
    await queryRunner.query(
      `ALTER TABLE "staff" ADD CONSTRAINT "CHK_staff_gender_enum" CHECK ("gender" IN ('MALE', 'FEMALE', 'OTHER'))`,
    );
    await queryRunner.query(
      `ALTER TABLE "staff" ADD CONSTRAINT "CHK_staff_salary_type" CHECK ("salary_type" IN ('MONTHLY', 'DAILY'))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_staff_gym_status_role" ON "staff" ("gym_id", "status", "role_code") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_staff_gym_prim_branch" ON "staff" ("gym_id", "primary_branch_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive staff profile columns, constraints, and indexes cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_staff_gym_prim_branch"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_staff_gym_status_role"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP CONSTRAINT IF EXISTS "CHK_staff_salary_type"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP CONSTRAINT IF EXISTS "CHK_staff_gender_enum"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "certifications"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "termination_date"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "payment_cycle"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "salary_type"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "contract_type"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "department"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "emergency_contact_phone"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "emergency_contact_name"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "pan_encrypted"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "ifsc_code"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "bank_name"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "address"`);
    await queryRunner.query(`ALTER TABLE "staff" DROP COLUMN IF EXISTS "gender"`);
  }
}
