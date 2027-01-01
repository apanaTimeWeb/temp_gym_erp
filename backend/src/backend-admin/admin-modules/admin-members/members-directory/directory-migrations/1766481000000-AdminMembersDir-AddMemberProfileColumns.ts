// RESPONSIBILITY: Additive forward migration adding profile, PII-encrypted, emergency, and index columns to TENANT_DB.members (Rules 24, 39A, 53, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766478540000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminMembersDirAddMemberProfileColumns1766481000000 implements MigrationInterface {
  name = 'AdminMembersDirAddMemberProfileColumns1766481000000';

  /** Adds profile/encrypted-PII columns, CHECK constraints, and scoped directory lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "members"
        ADD COLUMN IF NOT EXISTS "address" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "blood_group" varchar(8) NULL,
        ADD COLUMN IF NOT EXISTS "aadhaar_encrypted" text NULL,
        ADD COLUMN IF NOT EXISTS "medical_history" varchar(1000) NULL,
        ADD COLUMN IF NOT EXISTS "emergency_contact_name" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "emergency_contact_phone" varchar(20) NULL,
        ADD COLUMN IF NOT EXISTS "photo_url" varchar(500) NULL,
        ADD COLUMN IF NOT EXISTS "referral_source" varchar(80) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "members"
        ADD CONSTRAINT "CHK_members_blood_group_valid" CHECK (
          "blood_group" IS NULL OR "blood_group" IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')
        ),
        ADD CONSTRAINT "CHK_members_gender_valid" CHECK (
          "gender" IS NULL OR UPPER("gender") IN ('MALE', 'FEMALE', 'OTHER')
        ),
        ADD CONSTRAINT "CHK_members_currency_iso" CHECK (
          "currency" ~ '^[A-Z]{3}$'
        )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_members_gym_status_joined" ON "members" ("gym_id", "status", "joined_date") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_members_gym_due_active" ON "members" ("gym_id", "cached_due_minor") WHERE "deleted_at" IS NULL AND "cached_due_minor" > 0`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_members_gym_name_active" ON "members" ("gym_id", "full_name", "id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive profile columns, CHECK constraints, and lookup indexes cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_members_gym_name_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_members_gym_due_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_members_gym_status_joined"`);

    await queryRunner.query(`
      ALTER TABLE "members"
        DROP CONSTRAINT IF EXISTS "CHK_members_currency_iso",
        DROP CONSTRAINT IF EXISTS "CHK_members_gender_valid",
        DROP CONSTRAINT IF EXISTS "CHK_members_blood_group_valid"
    `);

    await queryRunner.query(`
      ALTER TABLE "members"
        DROP COLUMN IF EXISTS "referral_source",
        DROP COLUMN IF EXISTS "photo_url",
        DROP COLUMN IF EXISTS "emergency_contact_phone",
        DROP COLUMN IF EXISTS "emergency_contact_name",
        DROP COLUMN IF EXISTS "medical_history",
        DROP COLUMN IF EXISTS "aadhaar_encrypted",
        DROP COLUMN IF EXISTS "blood_group",
        DROP COLUMN IF EXISTS "address"
    `);
  }
}
