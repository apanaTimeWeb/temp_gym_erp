// RESPONSIBILITY: Creates immutable MASTER_DB.platform_saas_coupon_redemptions with named FKs and BIGINT minor units (Rules 24A, 29, 39A, 72, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> forward ADDITIVE / REVERSIBLE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingCouponsCreateCouponRedemptionsTable1766478460000 implements MigrationInterface {
  name = 'SuperadminBillingCouponsCreateCouponRedemptionsTable1766478460000';

  /** Creates append-only coupon redemptions ledger table with same-DB named FKs. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_saas_coupon_redemptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "coupon_id" uuid NOT NULL,
        "gym_id" uuid NOT NULL,
        "plan_id" uuid NULL,
        "discount_applied_minor" bigint NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "redeemed_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_platform_saas_coupon_redemptions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_plat_cpn_red_coupon" FOREIGN KEY ("coupon_id")
          REFERENCES "platform_saas_coupons"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_cpn_red_gym" FOREIGN KEY ("gym_id")
          REFERENCES "platform_gyms"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_plat_cpn_red_plan" FOREIGN KEY ("plan_id")
          REFERENCES "platform_saas_plans"("id") ON DELETE SET NULL,
        CONSTRAINT "CHK_plat_cpn_red_disc_nn" CHECK ("discount_applied_minor" >= 0),
        CONSTRAINT "CHK_plat_cpn_red_curr_len" CHECK (char_length("currency") = 3)
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_plat_cpn_red_coupon_redeemed" ON "platform_saas_coupon_redemptions" ("coupon_id", "redeemed_at" DESC)`,
    );
  }

  /** Drops index and immutable coupon redemptions table cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_plat_cpn_red_coupon_redeemed"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_coupon_redemptions"`);
  }
}
