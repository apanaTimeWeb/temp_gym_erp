// RESPONSIBILITY: Additive migration creating TENANT_DB.staff_ratings table for staff performance analytics (FCR-144).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminHrStaffCreateStaffRatingsTable1766482200000 implements MigrationInterface {
  name = 'AdminHrStaffCreateStaffRatingsTable1766482200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "staff_ratings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "staff_id" uuid NOT NULL,
        "member_id" uuid NULL,
        "rating_score" smallint NOT NULL,
        "comment" varchar(500) NULL,
        "rated_at" timestamptz NOT NULL DEFAULT NOW(),
        "created_at" timestamptz NOT NULL DEFAULT NOW(),
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz NULL,
        CONSTRAINT "PK_staff_ratings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_staff_ratings_staff_id" FOREIGN KEY ("staff_id") REFERENCES "staff"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_staff_ratings_member_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_staff_ratings_score_range" CHECK ("rating_score" BETWEEN 1 AND 5)
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_staff_ratings_gym_staff_dt" ON "staff_ratings" ("gym_id", "staff_id", "rated_at") WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_staff_ratings_gym_staff_dt"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "staff_ratings"`);
  }
}
