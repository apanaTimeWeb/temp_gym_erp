// RESPONSIBILITY: Additive forward migration adding template active/sort metadata, campaign audience_code, recipient dedupe UNIQUE index, provider metadata, CHECKs, and lookup indexes (Rules 24, 39A, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration (never alters 1766479500000).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminCommCampaignsAddTemplateAndDeliveryConstraints1766481960000
  implements MigrationInterface
{
  name = 'AdminCommCampaignsAddTemplateAndDeliveryConstraints1766481960000';

  /** Adds additive columns, CHECK constraints, unique active campaign-recipient guard, and lookup indexes. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "campaign_templates"
        ADD COLUMN IF NOT EXISTS "is_active" boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS "sort_order" integer NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE "campaign_templates"
        ADD CONSTRAINT "CHK_camp_tpl_title_nn" CHECK (length(btrim("title")) > 0),
        ADD CONSTRAINT "CHK_camp_tpl_sort_nn" CHECK ("sort_order" >= 0)
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_camp_tpl_gym_active" ON "campaign_templates" ("gym_id", "is_active", "sort_order" ASC, "template_type" ASC) WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      ALTER TABLE "campaigns"
        ADD COLUMN IF NOT EXISTS "audience_code" varchar(32) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "campaigns"
        ADD CONSTRAINT "CHK_campaigns_aud_code" CHECK (
          "audience_code" IS NULL OR "audience_code" IN ('PENDING_FEES', 'EXPIRING_SOON', 'ALL_ACTIVE')
        )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_campaigns_gym_status_dt" ON "campaigns" ("gym_id", "status", "created_at" DESC) WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      ALTER TABLE "campaign_recipients"
        ADD COLUMN IF NOT EXISTS "provider_message_id" varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS "error_code" varchar(64) NULL
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_camp_recip_camp_member" ON "campaign_recipients" ("campaign_id", "member_id") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_camp_recip_gym_status" ON "campaign_recipients" ("gym_id", "campaign_id", "delivery_status") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Reverts additive indexes, CHECK constraints, and columns cleanly in reverse dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_camp_recip_gym_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_camp_recip_camp_member"`);
    await queryRunner.query(`
      ALTER TABLE "campaign_recipients"
        DROP COLUMN IF EXISTS "error_code",
        DROP COLUMN IF EXISTS "provider_message_id"
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_campaigns_gym_status_dt"`);
    await queryRunner.query(`ALTER TABLE "campaigns" DROP CONSTRAINT IF EXISTS "CHK_campaigns_aud_code"`);
    await queryRunner.query(`ALTER TABLE "campaigns" DROP COLUMN IF EXISTS "audience_code"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_camp_tpl_gym_active"`);
    await queryRunner.query(`
      ALTER TABLE "campaign_templates"
        DROP CONSTRAINT IF EXISTS "CHK_camp_tpl_sort_nn",
        DROP CONSTRAINT IF EXISTS "CHK_camp_tpl_title_nn"
    `);
    await queryRunner.query(`
      ALTER TABLE "campaign_templates"
        DROP COLUMN IF EXISTS "sort_order",
        DROP COLUMN IF EXISTS "is_active"
    `);
  }
}
