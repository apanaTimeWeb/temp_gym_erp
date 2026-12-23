// RESPONSIBILITY: Creates TENANT_DB.members with FK to branches and partial unique email/phone indexes (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminMembersDirCreateMembersTable1766478540000 implements MigrationInterface {
  name = 'AdminMembersDirCreateMembersTable1766478540000';

  /** Creates members table and active lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "members_status_enum" AS ENUM ('ACTIVE', 'FROZEN', 'EXPIRED', 'INACTIVE', 'BLACKLISTED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "user_id" uuid NULL,
        "member_code" varchar(32) NOT NULL,
        "full_name" varchar(120) NOT NULL,
        "email" varchar(254) NULL,
        "phone" varchar(20) NOT NULL,
        "gender" varchar(24) NULL,
        "date_of_birth" date NULL,
        "cached_due_minor" integer NOT NULL DEFAULT 0,
        "cached_paid_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "members_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "joined_date" date NULL,
        CONSTRAINT "PK_members" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_members_amounts_nn" CHECK ("cached_due_minor" >= 0 AND "cached_paid_minor" >= 0),
        CONSTRAINT "FK_members_branches_branch_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_members_email_active" ON "members" ("gym_id", "email") WHERE "email" IS NOT NULL AND "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_members_phone_active" ON "members" ("branch_id", "phone") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_members_code_active" ON "members" ("gym_id", "member_code") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_members_branch_status" ON "members" ("branch_id", "status")`,
    );
  }

  /** Drops members table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "members"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "members_status_enum"`);
  }
}
