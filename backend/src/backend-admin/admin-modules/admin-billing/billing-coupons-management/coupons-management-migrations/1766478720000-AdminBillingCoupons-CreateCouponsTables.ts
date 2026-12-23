// RESPONSIBILITY: Creates TENANT_DB.coupons and immutable coupon_redemptions (FK to payments attached in 1766478960000).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class AdminBillingCouponsCreateCouponsTables1766478720000 implements MigrationInterface {
  name = 'AdminBillingCouponsCreateCouponsTables1766478720000';

  /** Creates coupons and immutable coupon_redemptions tables. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "coupons_discount_type_enum" AS ENUM ('FLAT', 'PERCENT')`);
    await queryRunner.query(
      `CREATE TYPE "coupons_status_enum" AS ENUM ('ACTIVE', 'EXPIRED', 'DISABLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "coupons" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "code" varchar(40) NOT NULL,
        "discount_type" "coupons_discount_type_enum" NOT NULL,
        "discount_value_minor" integer NOT NULL DEFAULT 0,
        "discount_percent" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "valid_from_date" date NOT NULL,
        "valid_until_date" date NOT NULL,
        "max_uses" integer NULL,
        "used_count" integer NOT NULL DEFAULT 0,
        "status" "coupons_status_enum" NOT NULL DEFAULT 'ACTIVE',
        CONSTRAINT "PK_coupons" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_coupons_uses_bounds" CHECK ("used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses")),
        CONSTRAINT "CHK_coupons_pct_bounds" CHECK ("discount_percent" >= 0 AND "discount_percent" <= 100),
        CONSTRAINT "CHK_coupons_val_nn" CHECK ("discount_value_minor" >= 0),
        CONSTRAINT "CHK_coupons_valid_dates" CHECK ("valid_until_date" >= "valid_from_date")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_coupons_code_active" ON "coupons" ("gym_id", "code") WHERE "deleted_at" IS NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "coupon_redemptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NULL,
        "coupon_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "payment_id" uuid NULL,
        "discount_minor" integer NOT NULL,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "reversed_at" timestamptz NULL,
        CONSTRAINT "PK_coupon_redemptions" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_cpn_redemp_disc_nn" CHECK ("discount_minor" >= 0),
        CONSTRAINT "FK_cpn_redemp_coupons_cpn_id" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_cpn_redemp_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_cpn_redemp_cpn_mem" ON "coupon_redemptions" ("coupon_id", "member_id")`,
    );
  }

  /** Drops coupon_redemptions, coupons, and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "coupon_redemptions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "coupons"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "coupons_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "coupons_discount_type_enum"`);
  }
}
