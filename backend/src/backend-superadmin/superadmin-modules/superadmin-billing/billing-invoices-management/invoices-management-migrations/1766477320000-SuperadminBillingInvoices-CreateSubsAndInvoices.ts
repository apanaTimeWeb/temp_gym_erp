// RESPONSIBILITY: Creates MASTER_DB.platform_saas_subscriptions and platform_saas_invoices (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingInvoicesCreateSubsAndInvoices1766477320000 implements MigrationInterface {
  name = 'SuperadminBillingInvoicesCreateSubsAndInvoices1766477320000';

  /** Creates subscriptions and invoices tables with money non-negative checks and FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "plat_saas_sub_status_enum" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'EXPIRED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "plat_saas_inv_status_enum" AS ENUM ('DRAFT', 'ISSUED', 'PAID', 'OVERDUE', 'VOID')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_saas_subscriptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "plan_id" uuid NOT NULL,
        "status" "plat_saas_sub_status_enum" NOT NULL DEFAULT 'TRIAL',
        "auto_renew" boolean NOT NULL DEFAULT true,
        "starts_at" timestamptz NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "amount_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        CONSTRAINT "PK_plat_saas_subscriptions" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_saas_sub_amt_nn" CHECK ("amount_minor" >= 0),
        CONSTRAINT "CHK_plat_saas_sub_dates" CHECK ("expires_at" >= "starts_at"),
        CONSTRAINT "FK_plat_saas_sub_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_saas_sub_plans_plan_id" FOREIGN KEY ("plan_id") REFERENCES "platform_saas_plans"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_saas_sub_gym_status" ON "platform_saas_subscriptions" ("gym_id", "status")`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_saas_invoices" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "subscription_id" uuid NULL,
        "invoice_number" varchar(64) NOT NULL,
        "subtotal_minor" integer NOT NULL DEFAULT 0,
        "discount_minor" integer NOT NULL DEFAULT 0,
        "tax_minor" integer NOT NULL DEFAULT 0,
        "total_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "plat_saas_inv_status_enum" NOT NULL DEFAULT 'DRAFT',
        "due_at" timestamptz NULL,
        "paid_at" timestamptz NULL,
        CONSTRAINT "PK_platform_saas_invoices" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_saas_inv_amts_nn" CHECK ("subtotal_minor" >= 0 AND "discount_minor" >= 0 AND "tax_minor" >= 0 AND "total_minor" >= 0),
        CONSTRAINT "FK_plat_saas_inv_gyms_gym_id" FOREIGN KEY ("gym_id") REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_saas_inv_subs_sub_id" FOREIGN KEY ("subscription_id") REFERENCES "platform_saas_subscriptions"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_saas_inv_num_active" ON "platform_saas_invoices" ("invoice_number") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_saas_inv_gym_status" ON "platform_saas_invoices" ("gym_id", "status")`,
    );
  }

  /** Drops invoices, subscriptions, and enum types cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_invoices"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_subscriptions"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_inv_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_sub_status_enum"`);
  }
}
