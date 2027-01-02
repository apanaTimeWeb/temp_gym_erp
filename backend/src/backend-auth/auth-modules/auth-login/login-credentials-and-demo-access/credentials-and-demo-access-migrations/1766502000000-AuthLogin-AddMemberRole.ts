// RESPONSIBILITY: Additive MASTER_DB migration adding MEMBER role to auth_user_role_enum for Member Portal.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AuthLoginAddMemberRole1766502000000 implements MigrationInterface {
  name = 'AuthLoginAddMemberRole1766502000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "auth_user_role_enum" ADD VALUE IF NOT EXISTS 'MEMBER'`,
    );
  }

  public async down(): Promise<void> {
    // PostgreSQL enum values cannot be dropped in place safely.
  }
}
