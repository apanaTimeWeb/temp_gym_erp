// RESPONSIBILITY: Creates TENANT_DB.grievances with FKs to branches and members (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerGrievancesCreateGrievancesTable1766479860000 implements MigrationInterface {
  name = 'ManagerGrievancesCreateGrievancesTable1766479860000';

  /** Creates grievances table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "grievances_status_enum" AS ENUM ('OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "grievances" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NULL,
        "subject" varchar(160) NOT NULL,
        "description" text NULL,
        "status" "grievances_status_enum" NOT NULL DEFAULT 'OPEN',
        "resolved_at" timestamptz NULL,
        CONSTRAINT "PK_grievances" PRIMARY KEY ("id"),
        CONSTRAINT "FK_grievances_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_grievances_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops grievances table and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "grievances"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "grievances_status_enum"`);
  }
}
