// RESPONSIBILITY: Creates TENANT_DB.member_subscriptions and membership_change_requests (Decision #1 — Rules 24, 60, 100).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> reversible ADDITIVE migration.

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerMembershipLifecycleCreateSubTables1766479680000 implements MigrationInterface {
  name = 'ManagerMembershipLifecycleCreateSubTables1766479680000';

  /** Creates member_subscriptions and membership_change_requests with FKs and money checks. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "member_subs_status_enum" AS ENUM ('PENDING', 'ACTIVE', 'FROZEN', 'EXPIRED', 'CANCELLED')`,
    );
    await queryRunner.query(
      `CREATE TYPE "mem_chg_req_status_enum" AS ENUM ('PENDING', 'APPROVED', 'REJECTED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "member_subscriptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "member_id" uuid NOT NULL,
        "plan_id" uuid NOT NULL,
        "coupon_id" uuid NULL,
        "total_minor" integer NOT NULL DEFAULT 0,
        "paid_minor" integer NOT NULL DEFAULT 0,
        "due_minor" integer NOT NULL DEFAULT 0,
        "currency" varchar(3) NOT NULL DEFAULT 'INR',
        "start_date" date NOT NULL,
        "end_date" date NOT NULL,
        "status" "member_subs_status_enum" NOT NULL DEFAULT 'ACTIVE',
        CONSTRAINT "PK_member_subscriptions" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_mem_subs_amts_nn" CHECK ("total_minor" >= 0 AND "paid_minor" >= 0 AND "due_minor" >= 0),
        CONSTRAINT "CHK_mem_subs_date_range" CHECK ("end_date" >= "start_date"),
        CONSTRAINT "FK_mem_subs_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_subs_members_mem_id" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_subs_mem_plans_plan_id" FOREIGN KEY ("plan_id") REFERENCES "membership_plans"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_subs_coupons_cpn_id" FOREIGN KEY ("coupon_id") REFERENCES "coupons"("id") ON DELETE RESTRICT
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_mem_subs_member_status" ON "member_subscriptions" ("member_id", "status")`,
    );

    await queryRunner.query(`
      CREATE TABLE "membership_change_requests" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "gym_id" uuid NOT NULL,
        "branch_id" uuid NOT NULL,
        "subscription_id" uuid NOT NULL,
        "requested_plan_id" uuid NULL,
        "request_type" varchar(40) NOT NULL,
        "reason" varchar(300) NULL,
        "status" "mem_chg_req_status_enum" NOT NULL DEFAULT 'PENDING',
        "decided_at" timestamptz NULL,
        CONSTRAINT "PK_membership_change_requests" PRIMARY KEY ("id"),
        CONSTRAINT "FK_mem_chg_req_branches_br_id" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_chg_req_subs_sub_id" FOREIGN KEY ("subscription_id") REFERENCES "member_subscriptions"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_mem_chg_req_plans_plan_id" FOREIGN KEY ("requested_plan_id") REFERENCES "membership_plans"("id") ON DELETE RESTRICT
      )
    `);
  }

  /** Drops membership_change_requests, member_subscriptions, and enums cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "membership_change_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "member_subscriptions"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "mem_chg_req_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "member_subs_status_enum"`);
  }
}
