// RESPONSIBILITY: Additive forward migration adding HALF_DAY status to TENANT_DB.attend_status_enum (4-way enum parity).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> additive enum extension (retained on down for PG safety).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / SAFE (PostgreSQL enum values cannot be dropped in place). */
export class AdminAttendanceAddHalfDayStatus1766501000000 implements MigrationInterface {
  name = 'AdminAttendanceAddHalfDayStatus1766501000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "attend_status_enum" ADD VALUE IF NOT EXISTS 'HALF_DAY'`,
    );
  }

  public async down(): Promise<void> {
    // Intentionally a no-op: PostgreSQL does not support dropping an individual enum value without recreating the type.
  }
}
