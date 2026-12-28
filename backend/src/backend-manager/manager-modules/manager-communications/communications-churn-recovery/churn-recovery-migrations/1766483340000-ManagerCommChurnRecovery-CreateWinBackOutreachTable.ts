// RESPONSIBILITY: Creates TENANT_DB.win_back_outreach owned exclusively by communications-churn-recovery (Rules 24, 39A, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerCommChurnRecoveryCreateWinBackOutreachTable1766483340000
  implements MigrationInterface
{
  name = 'ManagerCommChurnRecoveryCreateWinBackOutreachTable1766483340000';

  /** Creates win_back_outreach enums, table, FKs, CHECK constraints, and scoped lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "win_back_channel_enum" AS ENUM ('WHATSAPP', 'EMAIL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "win_back_tier_enum" AS ENUM ('SEVEN_DAYS', 'THIRTY_DAYS', 'NINETY_DAYS', 'CUSTOM')`,
    );
    await queryRunner.query(
      `CREATE TYPE "win_back_status_enum" AS ENUM ('SENT', 'PARTIAL', 'FAILED', 'SCHEDULED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "win_back_outreach" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "member_name" varchar(120) NOT NULL,
        "channel" "win_back_channel_enum" NOT NULL DEFAULT 'WHATSAPP',
        "template_tier" "win_back_tier_enum" NOT NULL DEFAULT 'CUSTOM',
        "subject" varchar(160) NULL,
        "message" varchar(2000) NOT NULL,
        "status" "win_back_status_enum" NOT NULL DEFAULT 'SCHEDULED',
        "sent_by_id" uuid NULL,
        "sent_by_name" varchar(120) NOT NULL DEFAULT 'Manager',
        "recipient_count" integer NOT NULL DEFAULT 1,
        "sent_count" integer NOT NULL DEFAULT 0,
        "delivered_count" integer NOT NULL DEFAULT 0,
        "failed_count" integer NOT NULL DEFAULT 0,
        "sent_at" timestamptz NOT NULL DEFAULT now(),
        "scheduled_at" timestamptz NULL,
        CONSTRAINT "PK_win_back_outreach" PRIMARY KEY ("id"),
        CONSTRAINT "FK_win_back_out_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_win_back_out_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "CHK_win_back_out_counts_nn" CHECK ("recipient_count" >= 0 AND "sent_count" >= 0 AND "delivered_count" >= 0 AND "failed_count" >= 0),
        CONSTRAINT "CHK_win_back_out_msg_nn" CHECK (length(btrim("message")) > 0),
        CONSTRAINT "CHK_win_back_out_email_subj" CHECK ("channel" <> 'EMAIL' OR ("subject" IS NOT NULL AND length(btrim("subject")) >= 3))
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_win_back_out_gym_br_mem" ON "win_back_outreach" ("gym_id", "branch_id", "member_id", "sent_at" DESC) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_win_back_out_gym_sent" ON "win_back_outreach" ("gym_id", "branch_id", "sent_at" DESC) WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops win_back_outreach table and enums cleanly in reverse dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_win_back_out_gym_sent"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_win_back_out_gym_br_mem"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "win_back_outreach"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "win_back_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "win_back_tier_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "win_back_channel_enum"`);
  }
}
