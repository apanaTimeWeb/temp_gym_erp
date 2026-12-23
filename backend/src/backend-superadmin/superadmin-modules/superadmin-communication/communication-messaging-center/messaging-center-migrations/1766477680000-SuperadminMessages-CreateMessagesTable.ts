// RESPONSIBILITY: Creates MASTER_DB.platform_messages with FK to platform_gyms (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminMessagesCreateMessagesTable1766477680000 implements MigrationInterface {
  name = 'SuperadminMessagesCreateMessagesTable1766477680000';

  /** Creates platform_messages table and gym index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_msg_channel_enum" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_msg_status_enum" AS ENUM ('QUEUED', 'SENT', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "channel" "plat_msg_channel_enum" NOT NULL,
        "recipient" varchar(254) NOT NULL,
        "body" text NOT NULL,
        "status" "plat_msg_status_enum" NOT NULL DEFAULT 'QUEUED',
        "sent_at" timestamptz NULL,
        CONSTRAINT "PK_platform_messages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_msg_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_msg_gym_status" ON "platform_messages" ("gym_id", "status")`,
    );
  }

  /** Drops platform_messages table and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_messages"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_msg_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_msg_channel_enum"`);
  }
}
