// RESPONSIBILITY: Creates MASTER_DB.platform_broadcasts and platform_broadcast_deliveries (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBroadcastsCreateBroadcastTables1766477620000 implements MigrationInterface {
  name = 'SuperadminBroadcastsCreateBroadcastTables1766477620000';

  /** Creates broadcasts header and per-gym delivery tables with FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_bcast_channel_enum" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP', 'IN_APP')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_bcast_status_enum" AS ENUM ('DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'FAILED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_bcast_del_status_enum" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_broadcasts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "title" varchar(160) NOT NULL,
        "body" text NOT NULL,
        "channel" "plat_bcast_channel_enum" NOT NULL,
        "status" "plat_bcast_status_enum" NOT NULL DEFAULT 'DRAFT',
        "scheduled_at" timestamptz NULL,
        CONSTRAINT "PK_platform_broadcasts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_bcast_status_sched" ON "platform_broadcasts" ("status", "scheduled_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_broadcast_deliveries" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "broadcast_id" uuid NOT NULL,
        "gym_id" uuid NOT NULL,
        "delivery_status" "plat_bcast_del_status_enum" NOT NULL DEFAULT 'PENDING',
        "sent_at" timestamptz NULL,
        "error_summary" varchar(300) NULL,
        CONSTRAINT "PK_plat_broadcast_deliveries" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_bcast_del_bc_id" FOREIGN KEY ("broadcast_id") REFERENCES "platform_broadcasts"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_bcast_del_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_bcast_del_bc_gym" ON "platform_broadcast_deliveries" ("broadcast_id", "gym_id") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops broadcast delivery tables and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_broadcast_deliveries"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_broadcasts"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_bcast_del_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_bcast_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_bcast_channel_enum"`);
  }
}
