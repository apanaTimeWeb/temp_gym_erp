// RESPONSIBILITY: Extends TENANT_DB.communication_automations with rule title, description, channel, template text, send_time, actor ref, and unique/index constraints (Rules 24, 39B, 60, 95, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerCommAutomationsAddRuleConfigColumns1766482740000
  implements MigrationInterface
{
  name = 'ManagerCommAutomationsAddRuleConfigColumns1766482740000';

  /** Adds channel enum, config columns, HH:mm CHECK, partial unique branch trigger index, and enabled index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "comm_auto_channel_enum" AS ENUM ('whatsapp', 'email')`,
    );

    await queryRunner.query(`
      ALTER TABLE "communication_automations"
        ADD COLUMN IF NOT EXISTS "title" varchar(120) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "description" varchar(500) NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "channel" "comm_auto_channel_enum" NOT NULL DEFAULT 'whatsapp',
        ADD COLUMN IF NOT EXISTS "message_template" text NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS "send_time" varchar(5) NOT NULL DEFAULT '09:00',
        ADD COLUMN IF NOT EXISTS "updated_by_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "communication_automations"
        ADD CONSTRAINT "CHK_comm_auto_send_time"
        CHECK ("send_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "UQ_comm_auto_br_trigger" ON "communication_automations" ("gym_id", "branch_id", "trigger_event") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_comm_auto_gym_br_enabled" ON "communication_automations" ("gym_id", "branch_id", "is_enabled")`,
    );
  }

  /** Reverts added indexes, CHECK constraint, columns, and enum cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_comm_auto_gym_br_enabled"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_comm_auto_br_trigger"`);
    await queryRunner.query(
      `ALTER TABLE "communication_automations" DROP CONSTRAINT IF EXISTS "CHK_comm_auto_send_time"`,
    );
    await queryRunner.query(`
      ALTER TABLE "communication_automations"
        DROP COLUMN IF EXISTS "updated_by_id",
        DROP COLUMN IF EXISTS "send_time",
        DROP COLUMN IF EXISTS "message_template",
        DROP COLUMN IF EXISTS "channel",
        DROP COLUMN IF EXISTS "description",
        DROP COLUMN IF EXISTS "title"
    `);
    await queryRunner.query(`DROP TYPE IF EXISTS "comm_auto_channel_enum"`);
  }
}
