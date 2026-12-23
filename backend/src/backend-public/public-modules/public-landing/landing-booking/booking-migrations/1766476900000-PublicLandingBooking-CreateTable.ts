// RESPONSIBILITY: Creates MASTER_DB.public_bookings table and enums (Rules 24, 60, 66, 95, 100, 102).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE DDL.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Recovery Classification: ADDITIVE / REVERSIBLE.
 * All constraint names explicitly named and <= 63 bytes (Rule 100).
 */
export class PublicLandingBookingCreateTable1766476900000 implements MigrationInterface {
  name = 'PublicLandingBookingCreateTable1766476900000';

  /** Creates public_bookings enum types, table, and lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public_bookings_type_enum" AS ENUM ('TRIAL', 'MEMBERSHIP', 'CLASS')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public_bookings_status_enum" AS ENUM ('NEW', 'CONTACTED', 'CONVERTED', 'CLOSED')`,
    );
    await queryRunner.query(`
      CREATE TABLE "public_bookings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "name" varchar(120) NOT NULL,
        "email" varchar(254) NOT NULL,
        "phone" varchar(15) NOT NULL,
        "booking_date" timestamptz NOT NULL,
        "booking_type" "public_bookings_type_enum" NOT NULL,
        "status" "public_bookings_status_enum" NOT NULL DEFAULT 'NEW',
        CONSTRAINT "PK_public_bookings" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_public_bookings_status_created_at" ON "public_bookings" ("status", "created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_public_bookings_email" ON "public_bookings" ("email")`,
    );
  }

  /** Drops public_bookings table and enum types cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "public_bookings"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public_bookings_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public_bookings_type_enum"`);
  }
}
