// RESPONSIBILITY: Creates TENANT_DB.campaign_templates, campaigns, and campaign_recipients (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminCommCampaignsCreateCampaignTables1766479500000 implements MigrationInterface {
  name = 'AdminCommCampaignsCreateCampaignTables1766479500000';

  /** Creates campaign template, campaign header, and recipient receipt tables with FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "campaign_template_type_enum" AS ENUM ('FEE_REMINDER', 'OVERDUE', 'RENEWAL', 'CUSTOM')`,
    );
    await queryRunner.query(
      `CREATE TYPE "campaigns_channel_enum" AS ENUM ('WHATSAPP', 'SMS', 'EMAIL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "campaigns_status_enum" AS ENUM ('DRAFT', 'SCHEDULED', 'SENDING', 'COMPLETED', 'FAILED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "camp_recip_delivery_status_enum" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "campaign_templates" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "title" varchar(120) NOT NULL,
        "body" text NOT NULL,
        "template_type" "campaign_template_type_enum" NOT NULL DEFAULT 'CUSTOM',
        CONSTRAINT "PK_campaign_templates" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "campaigns" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "template_id" uuid NULL,
        "name" varchar(140) NOT NULL,
        "channel" "campaigns_channel_enum" NOT NULL DEFAULT 'WHATSAPP',
        "status" "campaigns_status_enum" NOT NULL DEFAULT 'DRAFT',
        "scheduled_at" timestamptz NULL,
        CONSTRAINT "PK_campaigns" PRIMARY KEY ("id"),
        CONSTRAINT "FK_campaigns_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_campaigns_camp_tpl_tpl_id" FOREIGN KEY ("template_id") REFERENCES "campaign_templates"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "campaign_recipients" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "campaign_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "delivery_status" "camp_recip_delivery_status_enum" NOT NULL DEFAULT 'PENDING',
        "sent_at" timestamptz NULL,
        CONSTRAINT "PK_campaign_recipients" PRIMARY KEY ("id"),
        CONSTRAINT "FK_camp_recip_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_camp_recip_campaigns_camp_id" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_camp_recip_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops campaign tables and enums in dependency order. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "campaign_recipients"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "campaigns"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "campaign_templates"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "camp_recip_delivery_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "campaigns_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "campaigns_channel_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "campaign_template_type_enum"`);
  }
}
