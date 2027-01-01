// RESPONSIBILITY: Creates TENANT_DB.trainer_profiles extension table with explicit <=63-byte constraints and same-DB FK (Rules 24, 39A, 39B, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE forward migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * Constraint lengths verified <= 63 bytes:
 * - PK_trainer_profiles (19)
 * - FK_trainer_profiles_staff_st_id (31)
 * - UQ_trainer_profiles_gym_staff (29)
 * - CHK_trainer_profiles_exp_range (30)
 */
export class TrainerAccountProfileCreateTrainerProfilesTable1766483460000
  implements MigrationInterface
{
  name = 'TrainerAccountProfileCreateTrainerProfilesTable1766483460000';

  /** Creates trainer_profiles linked to TENANT_DB.staff with partial unique active-staff index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "trainer_profiles" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "staff_id" uuid NOT NULL,
        "specialization" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "bio" varchar(500) NULL,
        "experience_years" integer NULL,
        "profile_photo_url" varchar(512) NULL,
        "languages_spoken" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "account_holder_name" varchar(100) NULL,
        "emergency_contact_relation" varchar(60) NULL,
        CONSTRAINT "PK_trainer_profiles" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_trainer_profiles_exp_range" CHECK ("experience_years" IS NULL OR ("experience_years" >= 0 AND "experience_years" <= 50)),
        CONSTRAINT "FK_trainer_profiles_staff_st_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_trainer_profiles_gym_staff" ON "trainer_profiles" ("gym_id", "staff_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive trainer_profiles table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_trainer_profiles_gym_staff"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "trainer_profiles"`);
  }
}
