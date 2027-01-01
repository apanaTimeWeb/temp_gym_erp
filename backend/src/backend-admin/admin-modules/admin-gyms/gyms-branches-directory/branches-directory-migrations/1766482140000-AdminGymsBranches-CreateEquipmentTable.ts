// RESPONSIBILITY: Additive migration creating TENANT_DB.equipment inventory table for branch equipment benchmarks (FCR-142).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminGymsBranchesCreateEquipmentTable1766482140000 implements MigrationInterface {
  name = 'AdminGymsBranchesCreateEquipmentTable1766482140000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "equipment_status_enum" AS ENUM ('ACTIVE', 'MAINTENANCE', 'RETIRED');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "equipment" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "name" varchar(140) NOT NULL,
        "asset_code" varchar(64) NULL,
        "category" varchar(64) NOT NULL DEFAULT 'GENERAL',
        "quantity" integer NOT NULL DEFAULT 1,
        "status" "equipment_status_enum" NOT NULL DEFAULT 'ACTIVE',
        "created_at" timestamptz NOT NULL DEFAULT NOW(),
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz NULL,
        CONSTRAINT "PK_equipment_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_equipment_branch_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_equipment_quantity_nonneg" CHECK ("quantity" >= 0)
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_equipment_gym_branch_active" ON "equipment" ("gym_id", "branch_id") WHERE "deleted_at" IS NULL AND "status" <> 'RETIRED'::"equipment_status_enum"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_equipment_gym_branch_active"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "equipment"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "equipment_status_enum"`);
  }
}
