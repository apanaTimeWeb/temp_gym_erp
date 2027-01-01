// RESPONSIBILITY: Creates MASTER_DB.platform_saas_coupons with usage and discount CHECK constraints (Rules 24, 60, 100).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class SuperadminBillingCouponsCreateCouponsTable1766477380000 implements MigrationInterface {
  name = 'SuperadminBillingCouponsCreateCouponsTable1766477380000';

  /** Creates platform SaaS coupons table and partial unique code index. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "plat_saas_cpn_type_enum" AS ENUM ('FLAT', 'PERCENT')`);
    await queryRunner.query(
      `CREATE TYPE "plat_saas_cpn_status_enum" AS ENUM ('ACTIVE', 'EXPIRED', 'DISABLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "platform_saas_coupons" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "code" varchar(40) NOT NULL,
        "discount_type" "plat_saas_cpn_type_enum" NOT NULL,
        "discount_value_minor" integer NOT NULL DEFAULT 0,
        "discount_percent" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "valid_from" timestamptz NOT NULL,
        "valid_until" timestamptz NOT NULL,
        "max_uses" integer NULL,
        "used_count" integer NOT NULL DEFAULT 0,
        "status" "plat_saas_cpn_status_enum" NOT NULL DEFAULT 'ACTIVE',
        CONSTRAINT "PK_platform_saas_coupons" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_plat_saas_cpn_uses" CHECK ("used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses")),
        CONSTRAINT "CHK_plat_saas_cpn_pct" CHECK ("discount_percent" >= 0 AND "discount_percent" <= 100),
        CONSTRAINT "CHK_plat_saas_cpn_val_nn" CHECK ("discount_value_minor" >= 0),
        CONSTRAINT "CHK_plat_saas_cpn_dates" CHECK ("valid_until" >= "valid_from")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_plat_saas_cpn_code_active" ON "platform_saas_coupons" ("code") WHERE "deleted_at" IS NULL`,
    );
  }

  /** Drops coupons table and enum types cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_saas_coupons"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_cpn_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "plat_saas_cpn_type_enum"`);
  }
}
