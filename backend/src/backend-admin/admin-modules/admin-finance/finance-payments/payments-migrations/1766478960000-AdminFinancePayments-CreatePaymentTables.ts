// RESPONSIBILITY: Creates TENANT_DB.payments, payment_refunds, and attaches FK_cpn_redemp_payments_pay_id (Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminFinancePaymentsCreatePaymentTables1766478960000 implements MigrationInterface {
  name = 'AdminFinancePaymentsCreatePaymentTables1766478960000';

  /** Creates payments, payment_refunds, and attaches deferred coupon_redemptions.payment_id FK. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "payments_method_enum" AS ENUM ('CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE_GATEWAY')`,
    );
    await queryRunner.query(
      `CREATE TYPE "payments_status_enum" AS ENUM ('PENDING', 'PAID', 'COMPLETED', 'SETTLED', 'PARTIAL', 'FAILED', 'REVERSED', 'REFUNDED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "payment_refunds_status_enum" AS ENUM ('PENDING', 'PROCESSED', 'DISBURSED', 'FAILED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "payments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NULL,
        "amount_minor" integer NOT NULL,
        "fee_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "method" "payments_method_enum" NOT NULL,
        "status" "payments_status_enum" NOT NULL DEFAULT 'PENDING',
        "reference_code" varchar(80) NULL,
        "paid_at" timestamptz NULL,
        CONSTRAINT "PK_payments" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_payments_amt_nn" CHECK ("amount_minor" >= 0 AND "fee_minor" >= 0),
        CONSTRAINT "FK_payments_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_payments_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_payments_branch_status_paid" ON "payments" ("branch_id", "status", "paid_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "payment_refunds" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "payment_id" uuid NOT NULL,
        "amount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "status" "payment_refunds_status_enum" NOT NULL DEFAULT 'PENDING',
        "reason" varchar(300) NULL,
        "reversal_journal_id" uuid NULL,
        "processed_at" timestamptz NULL,
        CONSTRAINT "PK_payment_refunds" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_pay_refunds_amt_pos" CHECK ("amount_minor" > 0),
        CONSTRAINT "FK_pay_refunds_payments_pay_id" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_pay_refunds_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(
      `ALTER TABLE "coupon_redemptions" ADD CONSTRAINT "FK_cpn_redemp_payments_pay_id" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT`,
    );
  }

  /** Reverts deferred FK, payment_refunds, payments, and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "coupon_redemptions" DROP CONSTRAINT IF EXISTS "FK_cpn_redemp_payments_pay_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "payment_refunds"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payments"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payment_refunds_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payments_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "payments_method_enum"`);
  }
}
