// RESPONSIBILITY: Forward additive migration enforcing paid_minor <= total_minor on TENANT_DB.member_subscriptions (BUG-0293).
// FLOW: TENANT_RUNTIME_MIGRATIONS -> TypeORM runner -> forward additive CHECK constraint (reversible).

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Recovery Classification: ADDITIVE / REVERSIBLE. */
export class ManagerMembershipLifecycleAddPaidLteTotalCheck1766483520000 implements MigrationInterface {
  name = 'ManagerMembershipLifecycleAddPaidLteTotalCheck1766483520000';

  /** Adds CHECK constraint ensuring member subscription paid_minor never exceeds total_minor. */
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'CHK_mem_subs_paid_lte_total'
            AND conrelid = 'member_subscriptions'::regclass
        ) THEN
          ALTER TABLE "member_subscriptions"
            ADD CONSTRAINT "CHK_mem_subs_paid_lte_total"
            CHECK ("paid_minor" <= "total_minor");
        END IF;
      END $$;
    `);
  }

  /** Drops CHK_mem_subs_paid_lte_total cleanly. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "member_subscriptions" DROP CONSTRAINT IF EXISTS "CHK_mem_subs_paid_lte_total"`,
    );
  }
}
