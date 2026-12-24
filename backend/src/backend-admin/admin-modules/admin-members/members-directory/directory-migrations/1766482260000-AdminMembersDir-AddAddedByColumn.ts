// RESPONSIBILITY: Additive migration adding nullable added_by staff attribution FK to TENANT_DB.members (FCR-145).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminMembersDirAddAddedByColumn1766482260000 implements MigrationInterface {
  name = 'AdminMembersDirAddAddedByColumn1766482260000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "members"
        ADD COLUMN IF NOT EXISTS "added_by" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "members"
        ADD CONSTRAINT "FK_members_added_by_staff" FOREIGN KEY ("added_by") REFERENCES "staff"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_members_gym_added_by_dt" ON "members" ("gym_id", "added_by", "joined_date") WHERE "deleted_at" IS NULL AND "added_by" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_members_gym_added_by_dt"`);
    await queryRunner.query(`ALTER TABLE "members" DROP CONSTRAINT IF EXISTS "FK_members_added_by_staff"`);
    await queryRunner.query(`ALTER TABLE "members" DROP COLUMN IF EXISTS "added_by"`);
  }
}
