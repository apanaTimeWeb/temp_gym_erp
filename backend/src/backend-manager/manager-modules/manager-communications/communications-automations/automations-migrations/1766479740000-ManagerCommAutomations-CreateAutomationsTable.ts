// RESPONSIBILITY: Creates TENANT_DB.communication_automations table (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerCommAutomationsCreateAutomationsTable1766479740000 implements MigrationInterface {
  name = 'ManagerCommAutomationsCreateAutomationsTable1766479740000';

  /** Creates communication_automations with FK to branches and campaign_templates. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "communication_automations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "trigger_event" varchar(100) NOT NULL,
        "template_id" uuid NULL,
        "is_enabled" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_communication_automations" PRIMARY KEY ("id"),
        CONSTRAINT "FK_comm_auto_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_comm_auto_camp_tpl_tpl_id" FOREIGN KEY ("template_id") REFERENCES "campaign_templates"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops communication_automations cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "communication_automations"`);
  }
}
