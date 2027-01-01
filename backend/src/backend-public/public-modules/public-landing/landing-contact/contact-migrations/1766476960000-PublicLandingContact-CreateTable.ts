// RESPONSIBILITY: Creates MASTER_DB.public_contacts table and status enum (Rules 24, 60, 66, 95, 100, 102).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * All constraint names explicitly named and <= 63 bytes (Rule 100).
 */
export class PublicLandingContactCreateTable1766476960000 implements MigrationInterface {
  name = 'PublicLandingContactCreateTable1766476960000';

  /** Creates public_contacts enum, table, and triage index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public_contacts_status_enum" AS ENUM ('NEW', 'REVIEWED', 'RESOLVED')`,
    );
    await queryRunner.query(`
      CREATE TABLE "public_contacts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "name" varchar(120) NOT NULL,
        "email" varchar(254) NOT NULL,
        "message" varchar(2000) NOT NULL,
        "status" "public_contacts_status_enum" NOT NULL DEFAULT 'NEW',
        CONSTRAINT "PK_public_contacts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_public_contacts_status_created_at" ON "public_contacts" ("status", "created_at")`,
    );
  }

  /** Drops public_contacts table and status enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "public_contacts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public_contacts_status_enum"`);
  }
}
