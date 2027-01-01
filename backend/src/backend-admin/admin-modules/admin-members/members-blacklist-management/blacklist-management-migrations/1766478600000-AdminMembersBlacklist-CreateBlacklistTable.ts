// RESPONSIBILITY: Creates TENANT_DB.member_blacklist_entries with FKs to members and branches (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminMembersBlacklistCreateBlacklistTable1766478600000 implements MigrationInterface {
  name = 'AdminMembersBlacklistCreateBlacklistTable1766478600000';

  /** Creates member_blacklist_entries table. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "member_blacklist_entries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "reason" varchar(300) NOT NULL,
        "blacklisted_by_user_id" uuid NULL,
        "lifted_at" timestamptz NULL,
        CONSTRAINT "PK_member_blacklist_entries" PRIMARY KEY ("id"),
        CONSTRAINT "FK_mem_blacklist_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_blacklist_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_mem_blacklist_mem_id" ON "member_blacklist_entries" ("member_id")`,
    );
  }

  /** Drops member_blacklist_entries cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "member_blacklist_entries"`);
  }
}
