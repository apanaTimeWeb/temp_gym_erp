// RESPONSIBILITY: Additive migration adding nullable subscription_id and plan_id FKs to TENANT_DB.payments (FCR-157).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePaymentsAddSubscriptionAndPlanColumns1766482320000 implements MigrationInterface {
  name = 'AdminFinancePaymentsAddSubscriptionAndPlanColumns1766482320000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "payments"
        ADD COLUMN IF NOT EXISTS "subscription_id" uuid NULL,
        ADD COLUMN IF NOT EXISTS "plan_id" uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "payments"
        ADD CONSTRAINT "FK_payments_subscription_id" FOREIGN KEY ("subscription_id") REFERENCES "member_subscriptions"("id") ON DELETE SET NULL,
        ADD CONSTRAINT "FK_payments_plan_id" FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payments_gym_sub" ON "payments" ("gym_id", "subscription_id") WHERE "deleted_at" IS NULL AND "subscription_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_payments_gym_plan" ON "payments" ("gym_id", "plan_id") WHERE "deleted_at" IS NULL AND "plan_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payments_gym_plan"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_payments_gym_sub"`);
    await queryRunner.query(`
      ALTER TABLE "payments"
        DROP CONSTRAINT IF EXISTS "FK_payments_plan_id",
        DROP CONSTRAINT IF EXISTS "FK_payments_subscription_id"
    `);
    await queryRunner.query(`
      ALTER TABLE "payments"
        DROP COLUMN IF EXISTS "plan_id",
        DROP COLUMN IF EXISTS "subscription_id"
    `);
  }
}
