// RESPONSIBILITY: Creates TENANT_DB.manager_campaigns owned exclusively by communications-compose (Rules 24, 39A, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerCommComposeCreateManagerCampaignsTable1766483400000
  implements MigrationInterface
{
  name = 'ManagerCommComposeCreateManagerCampaignsTable1766483400000';

  /** Creates manager_campaigns enums, table, FK, CHECK constraints, and scoped lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "mgr_camp_channel_enum" AS ENUM ('WHATSAPP', 'EMAIL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "mgr_camp_segment_enum" AS ENUM ('ALL_ACTIVE', 'EXPIRING_7_DAYS', 'EXPIRING_30_DAYS', 'EXPIRED', 'PENDING_PAYMENT', 'CUSTOM')`,
    );
    await queryRunner.query(
      `CREATE TYPE "mgr_camp_status_enum" AS ENUM ('SENT', 'PARTIAL', 'FAILED', 'SCHEDULED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "manager_campaigns" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "title" varchar(120) NOT NULL,
        "channel" "mgr_camp_channel_enum" NOT NULL DEFAULT 'WHATSAPP',
        "segment" "mgr_camp_segment_enum" NOT NULL DEFAULT 'ALL_ACTIVE',
        "segment_label" varchar(120) NOT NULL,
        "subject" varchar(160) NULL,
        "message" varchar(2000) NOT NULL,
        "status" "mgr_camp_status_enum" NOT NULL DEFAULT 'SCHEDULED',
        "recipient_count" integer NOT NULL DEFAULT 0,
        "sent_count" integer NOT NULL DEFAULT 0,
        "delivered_count" integer NOT NULL DEFAULT 0,
        "failed_count" integer NOT NULL DEFAULT 0,
        "sent_by_id" uuid NULL,
        "sent_by_name" varchar(120) NOT NULL DEFAULT 'Manager',
        "sent_at" timestamptz NOT NULL DEFAULT now(),
        "scheduled_at" timestamptz NULL,
        CONSTRAINT "PK_manager_campaigns" PRIMARY KEY ("id"),
        CONSTRAINT "FK_mgr_camp_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_mgr_camp_title_nn" CHECK (length(btrim("title")) >= 2),
        CONSTRAINT "CHK_mgr_camp_msg_nn" CHECK (length(btrim("message")) > 0),
        CONSTRAINT "CHK_mgr_camp_counts_nn" CHECK ("recipient_count" >= 0 AND "sent_count" >= 0 AND "delivered_count" >= 0 AND "failed_count" >= 0),
        CONSTRAINT "CHK_mgr_camp_email_subj" CHECK ("channel" <> 'EMAIL' OR ("subject" IS NOT NULL AND length(btrim("subject")) > 0))
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_mgr_camp_gym_br_sent" ON "manager_campaigns" ("gym_id", "branch_id", "sent_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_mgr_camp_gym_ch_stat" ON "manager_campaigns" ("gym_id", "branch_id", "channel", "status") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops manager_campaigns table and enums cleanly in reverse dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mgr_camp_gym_ch_stat"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_mgr_camp_gym_br_sent"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "manager_campaigns"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "mgr_camp_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "mgr_camp_segment_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "mgr_camp_channel_enum"`);
  }
}
